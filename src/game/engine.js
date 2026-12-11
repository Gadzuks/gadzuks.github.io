import { BUILDINGS, FOOTPRINTS, INCOME, START, TOWER, UNITS, VETERAN, WALL, WAVES, ZOMBIES, waveComposition } from "./config";
import { computeLayout, segmentAt } from "./layout";

// The colony simulation. Everything lives in colony space (d, l; see
// layout.js) and is stepped at a fixed rate by the React shell. Visual
// effects are plain data here; render.js draws them.

const rand = (a, b) => a + Math.random() * (b - a);
const dist = (a, b) => Math.hypot(a.d - b.d, a.l - b.l);
let nextId = 1;

export class Game {
  constructor(W, H, { audio, onEvent } = {}) {
    this.audio = audio;
    this.onEvent = onEvent || (() => {});
    this.layout = computeLayout(W, H);
    this.reset();
  }

  reset() {
    const L = this.layout;
    this.gold = START.gold;
    this.wood = START.wood;
    this.incomeT = 0;
    this.time = 0;
    this.wave = 0;
    this.phase = "countdown";
    this.countdown = WAVES.firstCountdown;
    this.spawnQueue = [];
    this.spawnT = 0;
    this.trickleT = 2.5;
    this.kills = 0;
    this.lost = 0;
    this.ended = null;
    this.endless = false;
    this.paused = false;
    this.mode = null;
    this.ghost = null;
    this.wallStone = false;
    this.shake = 0;
    this.segments = L.segments.map((s) => ({ ...s, hp: WALL.hp, max: WALL.hp, broken: false, repair: null, hitT: 0 }));
    this.buildings = L.buildings.map((b) => {
      const spec = BUILDINGS[b.type];
      return { ...b, id: nextId++, hp: spec.hp, max: spec.hp, r: spec.radius * L.U, foot: FOOTPRINTS[b.type], dead: false, hitT: 0, puffT: Math.random() };
    });
    this.command = this.buildings[0];
    this.soldiers = [];
    this.zombies = [];
    this.towers = [];
    this.queue = [];
    this.fx = { tracers: [], flashes: [], particles: [], decals: [], floaters: [], orders: [] };
    // The starting squad is spread along the wall so every stretch is covered
    const span = L.lMax - L.lMin;
    [0.2, 0.4, 0.6, 0.8].forEach((f) => this.addSoldier("soldier", L.stationD, L.lMin + span * f));
  }

  // --- Layout --------------------------------------------------------------

  resize(W, H) {
    const old = this.layout;
    const next = computeLayout(W, H);
    if (old.W === W && old.H === H) return;
    const mapD = (d) =>
      d <= old.wallD
        ? next.dMin + ((d - old.dMin) / (old.wallD - old.dMin)) * (next.wallD - next.dMin)
        : next.wallD + ((d - old.wallD) / (old.dMax - old.wallD)) * (next.dMax - next.wallD);
    const mapL = (l) => next.lMin + ((l - old.lMin) / (old.lMax - old.lMin)) * (next.lMax - next.lMin);
    const unmapL = (l) => old.lMin + ((l - next.lMin) / (next.lMax - next.lMin)) * (old.lMax - old.lMin);
    const ratio = next.U / old.U;
    const move = (e) => {
      e.d = mapD(e.d);
      e.l = mapL(e.l);
      if (e.r) e.r *= ratio;
    };
    [...this.soldiers, ...this.zombies, ...this.towers].forEach(move);
    this.soldiers.forEach((s) => {
      if (s.order) s.order.path.forEach((p) => ((p.d = mapD(p.d)), (p.l = mapL(p.l))));
      s.speed *= ratio;
    });
    this.zombies.forEach((z) => {
      z.speed *= ratio;
      z.lane = mapL(z.lane);
      z.baseLane = mapL(z.baseLane);
    });
    const oldSegs = this.segments;
    this.layout = next;
    this.segments = next.segments.map((s) => {
      const src = oldSegs[Math.min(oldSegs.length - 1, Math.max(0, Math.floor((unmapL(s.lc) - oldSegs[0].l0) / old.segLen)))];
      return { ...s, hp: src.hp, max: src.max, broken: src.broken, repair: null, hitT: 0 };
    });
    this.buildings.forEach((b, i) => {
      b.d = next.buildings[i].d;
      b.l = next.buildings[i].l;
      b.r *= ratio;
    });
    for (const list of Object.values(this.fx)) list.length = 0;
  }

  // The live wall segment (with HP) covering lateral position l
  segAt(l) {
    return this.segments[segmentAt(this.layout, l).i];
  }

  screenToColony(x, y) {
    const [d, l] = this.layout.toColony(x, y);
    return { d, l };
  }

  pan(e) {
    const [x] = this.layout.toScreen(e.d, e.l);
    return (x / this.layout.W) * 1.6 - 0.8;
  }

  // --- Entities ------------------------------------------------------------

  addSoldier(kind, d, l) {
    const spec = UNITS[kind];
    const U = this.layout.U;
    const s = {
      id: nextId++,
      kind,
      d,
      l,
      hp: spec.hp,
      max: spec.hp,
      r: spec.radius * U,
      speed: spec.speed * U,
      cd: rand(0, 0.5),
      aim: 0,
      target: null,
      focus: null,
      order: null,
      hold: false,
      kills: 0,
      vet: false,
      selected: false,
      walk: Math.random() * 6,
      moving: false,
      recoil: 0,
      hitT: 0,
      retarget: 0,
      dead: false,
    };
    this.soldiers.push(s);
    return s;
  }

  spawnZombie(type, l, extraD = 0) {
    const spec = ZOMBIES[type];
    const U = this.layout.U;
    const z = {
      id: nextId++,
      type,
      d: this.layout.spawnD + extraD + rand(0, 30 * U),
      l,
      hp: spec.hp,
      max: spec.hp,
      r: spec.radius * U,
      speed: spec.speed * U * rand(0.85, 1.15),
      cd: rand(0, spec.rate),
      lane: l,
      baseLane: l,
      jitter: rand(-1, 1),
      phase: rand(0, 6.28),
      kd: 0,
      kl: 0,
      hitT: 0,
      retarget: rand(0, 0.4),
      prey: null,
      target: null,
      attackAnim: 0,
      face: Math.PI,
      dead: false,
      wave: this.wave,
    };
    this.zombies.push(z);
    return z;
  }

  // --- Simulation ----------------------------------------------------------

  update(dt) {
    if (this.paused || this.ended) {
      this.updateFx(this.ended ? dt : 0);
      return;
    }
    this.time += dt;
    this.updateEconomy(dt);
    this.updateWaves(dt);
    this.updateQueue(dt);
    this.updateRepairs(dt);
    this.updateSoldiers(dt);
    this.updateTowers(dt);
    this.updateZombies(dt);
    this.separate();
    this.zombies = this.zombies.filter((z) => !z.dead);
    this.soldiers = this.soldiers.filter((s) => !s.dead);
    this.towers = this.towers.filter((t) => !t.dead);
    this.updateFx(dt);
    this.shake = Math.max(0, this.shake - dt * 18);
    if (this.command.dead && !this.ended) this.finish("defeat");
  }

  updateEconomy(dt) {
    this.incomeT += dt;
    while (this.incomeT >= INCOME.every) {
      this.incomeT -= INCOME.every;
      if (this.command.dead) break;
      const cottages = this.buildings.filter((b) => b.type === "cottage" && !b.dead).length;
      this.gold += INCOME.commandGold + INCOME.cottageGold * cottages;
      this.wood += INCOME.commandWood;
    }
  }

  updateWaves(dt) {
    const L = this.layout;
    if (this.phase === "countdown") {
      this.countdown -= dt;
      this.trickleT -= dt;
      if (this.trickleT <= 0) {
        this.trickleT = WAVES.trickleEvery * rand(0.8, 1.2);
        if (this.zombies.length < 10) {
          const n = this.wave >= 2 ? 2 : 1;
          const l = rand(L.lMin + 40 * L.U, L.lMax - 40 * L.U);
          for (let i = 0; i < n; i++) this.spawnZombie("walker", l + rand(-30, 30) * L.U, i * 20 * L.U);
        }
      }
      if (this.countdown <= 0) this.startWave();
    } else if (this.phase === "spawning") {
      this.spawnT += dt;
      while (this.spawnQueue.length && this.spawnQueue[0].at <= this.spawnT) {
        const s = this.spawnQueue.shift();
        this.spawnZombie(s.type, s.l);
      }
      if (!this.spawnQueue.length) this.phase = "fighting";
    } else if (this.phase === "fighting") {
      if (!this.zombies.length) {
        if (!this.endless && this.wave >= WAVES.total) {
          this.finish("victory");
        } else {
          this.phase = "countdown";
          this.countdown = WAVES.countdown;
          this.trickleT = WAVES.trickleEvery;
          this.onEvent({ type: "cleared", wave: this.wave });
        }
      }
    }
  }

  startWave() {
    const L = this.layout;
    this.wave += 1;
    this.phase = "spawning";
    this.spawnT = 0;
    const comp = waveComposition(this.wave);
    const count = 2 + Math.floor(this.wave / 2);
    const clusters = Array.from({ length: count }, (_, i) => ({
      l: rand(L.lMin + 50 * L.U, L.lMax - 50 * L.U),
      at: (i / count) * comp.duration * 0.8,
    }));
    const queue = [];
    for (const type of ["walker", "runner", "brute"]) {
      for (let i = 0; i < comp[type]; i++) {
        const c = clusters[Math.floor(Math.random() * clusters.length)];
        const late = type === "brute" ? comp.duration * 0.35 : 0;
        queue.push({ type, l: c.l + rand(-70, 70) * L.U, at: Math.min(comp.duration, c.at + late + rand(0, 7)) });
      }
    }
    queue.forEach((q) => (q.l = Math.min(L.lMax - 16, Math.max(L.lMin + 16, q.l))));
    queue.sort((a, b) => a.at - b.at);
    this.spawnQueue = queue;
    this.audio?.horn();
    this.onEvent({ type: "wave", wave: this.wave, final: !this.endless && this.wave === WAVES.total, count: queue.length });
  }

  sendWaveNow() {
    if (this.phase !== "countdown" || this.ended) return;
    const bonus = Math.max(0, Math.round(this.countdown * 2));
    this.gold += bonus;
    if (bonus) this.floatText(this.command.d, this.command.l, 70, `+${bonus} early bonus`, "#f2c46b");
    this.countdown = 0;
  }

  finish(result) {
    this.ended = result;
    this.mode = null;
    this.audio?.fanfare(result === "victory");
    this.onEvent({ type: result, wave: this.wave, kills: this.kills });
  }

  continueEndless() {
    this.endless = true;
    this.ended = null;
    this.phase = "countdown";
    this.countdown = WAVES.countdown;
  }

  updateQueue(dt) {
    const job = this.queue[0];
    if (!job || this.command.dead) return;
    job.t += dt;
    if (job.t < job.total) return;
    this.queue.shift();
    const L = this.layout;
    const c = this.command;
    const s = this.addSoldier(job.kind, c.d + c.r * 0.9, c.l + rand(-10, 10) * L.U);
    const lateral = L.lMid + rand(-0.55, 0.55) * L.half;
    this.orderMove([s], L.stationD - rand(0, 26) * L.U, lateral, "move", false);
    this.audio?.ding();
    this.onEvent({ type: "trained", kind: job.kind });
  }

  updateRepairs(dt) {
    for (const seg of this.segments) {
      seg.hitT = Math.max(0, seg.hitT - dt);
      const r = seg.repair;
      if (!r) continue;
      r.t += dt;
      seg.hp = Math.min(seg.max, seg.hp + r.rate * dt);
      r.clank -= dt;
      if (r.clank <= 0) {
        r.clank = 0.32;
        this.audio?.hammer(this.pan({ d: this.layout.wallD, l: seg.lc }));
        this.burst(this.layout.wallD, rand(seg.l0, seg.l1), 16 * this.layout.U, 4, "spark");
      }
      if (r.t >= r.total) {
        seg.repair = null;
        seg.hp = seg.max;
        if (seg.broken) {
          seg.broken = false;
          const L = this.layout;
          const front = L.wallD + L.wallT / 2;
          for (const z of this.zombies) {
            if (z.l >= seg.l0 - z.r && z.l <= seg.l1 + z.r && Math.abs(z.d - L.wallD) < L.wallT / 2 + z.r) z.d = front + z.r;
          }
        }
      }
    }
  }

  // Soldiers: acquire the nearest zombie in range (or the focus target),
  // walk their orders, turn their rifles, fire.
  updateSoldiers(dt) {
    const L = this.layout;
    for (const s of this.soldiers) {
      const spec = UNITS[s.kind];
      const range = spec.range * L.U;
      s.cd -= dt;
      s.hitT = Math.max(0, s.hitT - dt);
      s.recoil = Math.max(0, s.recoil - dt * 8);
      s.retarget -= dt;
      if (s.focus?.dead) s.focus = null;
      if (s.target?.dead || (s.target && dist(s, s.target) > range)) s.target = null;
      if (!s.focus && (s.retarget <= 0 || !s.target)) {
        s.retarget = 0.25;
        s.target = this.nearestZombie(s, range);
      }
      const target = s.focus && dist(s, s.focus) <= range ? s.focus : s.focus ? null : s.target;

      let goal = null;
      if (s.focus && !target && !s.hold) goal = s.focus;
      else if (s.order) {
        if (s.order.type === "attack" && target) goal = null;
        else goal = s.order.path[0];
      }
      s.moving = false;
      if (goal) {
        const dd = goal.d - s.d;
        const dl = goal.l - s.l;
        const len = Math.hypot(dd, dl);
        const step = s.speed * dt;
        if (len <= step + 0.5) {
          if (goal !== s.focus) {
            s.d = goal.d;
            s.l = goal.l;
            s.order.path.shift();
            if (!s.order.path.length) s.order = null;
          }
        } else {
          const prevD = s.d;
          s.d += (dd / len) * step;
          s.l += (dl / len) * step;
          this.constrainWall(s, prevD, true);
          s.moving = true;
          s.walk += dt * 11;
        }
      }
      s.d = Math.min(L.dMax - s.r, Math.max(L.dMin + s.r, s.d));
      s.l = Math.min(L.lMax - s.r, Math.max(L.lMin + s.r, s.l));

      let want = 0;
      if (target) want = Math.atan2(target.l - s.l, target.d - s.d);
      else if (s.moving && goal) want = Math.atan2(goal.l - s.l, goal.d - s.d);
      else want = s.d > L.wallD ? Math.atan2(0, 1) : s.aimIdle ?? 0;
      let diff = ((want - s.aim + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
      s.aim += Math.sign(diff) * Math.min(Math.abs(diff), dt * 12);
      diff = ((want - s.aim + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
      if (target && s.cd <= 0 && Math.abs(diff) < 0.3) this.fire(s, target, spec);
    }
  }

  nearestZombie(from, range) {
    let best = null;
    let bestD = range;
    for (const z of this.zombies) {
      if (z.dead || z.d > this.layout.dMax + 4) continue;
      const d = dist(from, z);
      if (d < bestD) {
        bestD = d;
        best = z;
      }
    }
    return best;
  }

  fire(shooter, z, spec, tower = false) {
    const L = this.layout;
    const sniper = shooter.kind === "sniper";
    shooter.cd = spec.rate * (shooter.vet ? VETERAN.rate : 1) * rand(0.92, 1.08);
    shooter.recoil = 1;
    const ang = shooter.aim;
    const len = (tower ? 16 : sniper ? 22 : 17) * L.U;
    const h0 = (tower ? 44 : 15) * L.U;
    const md = shooter.d + Math.cos(ang) * len;
    const ml = shooter.l + Math.sin(ang) * len;
    const hit = Math.random() < spec.accuracy;
    const zh = (z.type === "brute" ? 20 : 12) * L.U;
    let ed = z.d;
    let el = z.l;
    if (!hit) {
      const side = Math.random() < 0.5 ? -1 : 1;
      ed = z.d + Math.cos(ang) * 30 * L.U - Math.sin(ang) * side * 14 * L.U;
      el = z.l + Math.sin(ang) * 30 * L.U + Math.cos(ang) * side * 14 * L.U;
    }
    this.fx.tracers.push({ d0: md, l0: ml, h0, d1: ed, l1: el, h1: hit ? zh : 4 * L.U, life: sniper ? 0.14 : 0.09, max: sniper ? 0.14 : 0.09, sniper });
    this.fx.flashes.push({ d: md, l: ml, h: h0, ang, life: 0.07, max: 0.07, big: sniper || tower });
    if (!tower) {
      const side = ang + Math.PI / 2;
      this.fx.particles.push({
        kind: "casing",
        d: shooter.d,
        l: shooter.l,
        h: 13 * L.U,
        vd: Math.cos(side) * rand(30, 60) * L.U - Math.cos(ang) * 12 * L.U,
        vl: Math.sin(side) * rand(30, 60) * L.U - Math.sin(ang) * 12 * L.U,
        vh: rand(40, 70) * L.U,
        rot: rand(0, 6),
        vr: rand(-18, 18),
        life: 1.6,
        max: 1.6,
        size: L.U,
        grav: 260 * L.U,
        bounce: true,
      });
    }
    if (sniper) this.audio?.sniper(this.pan(shooter));
    else this.audio?.rifle(this.pan(shooter));
    if (hit) {
      const knock = (z.type === "brute" ? 14 : sniper ? 90 : 46) * L.U;
      this.hurtZombie(z, spec.damage, Math.cos(ang) * knock, Math.sin(ang) * knock, shooter);
    } else {
      this.burst(ed, el, 2, 3, "dust");
    }
  }

  hurtZombie(z, dmg, kd, kl, src) {
    if (z.dead) return;
    const L = this.layout;
    z.hp -= dmg;
    z.hitT = 0.09;
    z.kd += kd;
    z.kl += kl;
    this.burst(z.d, z.l, (z.type === "brute" ? 20 : 12) * L.U, z.type === "brute" ? 6 : 4, "goo");
    this.burst(z.d, z.l, (z.type === "brute" ? 20 : 12) * L.U, 2, "spark");
    if (z.hp > 0) return;
    z.dead = true;
    const spec = ZOMBIES[z.type];
    this.kills += 1;
    this.gold += spec.bounty;
    this.floatText(z.d, z.l, (z.type === "brute" ? 34 : 24) * L.U, `+${spec.bounty}`, "#f2c46b");
    this.fx.decals.push({ d: z.d, l: z.l, r: z.r * rand(1.3, 1.8), life: 7, max: 7, seed: Math.random() * 1000, big: z.type === "brute" });
    this.burst(z.d, z.l, 8 * L.U, z.type === "brute" ? 14 : 7, "goo");
    if (src && !src.tower) {
      src.kills += 1;
      const spec2 = UNITS[src.kind];
      if (!src.vet && src.kills >= spec2.veteranKills) {
        src.vet = true;
        src.max += VETERAN.hp;
        src.hp += VETERAN.hp;
        this.floatText(src.d, src.l, 36 * L.U, "Veteran!", "#ffd76a");
        this.audio?.ding();
      }
    }
  }

  hurtSoldier(s, dmg) {
    const L = this.layout;
    s.hp -= dmg;
    s.hitT = 0.12;
    this.burst(s.d, s.l, 14 * L.U, 3, "blood");
    if (s.hp > 0) return;
    s.dead = true;
    this.lost += 1;
    this.fx.decals.push({ d: s.d, l: s.l, r: 10 * L.U, life: 9, max: 9, seed: Math.random() * 1000, human: true });
    this.onEvent({ type: "lost", kind: s.kind });
  }

  updateTowers(dt) {
    const L = this.layout;
    for (const t of this.towers) {
      t.hitT = Math.max(0, t.hitT - dt);
      t.recoil = Math.max(0, (t.recoil || 0) - dt * 8);
      if (t.build < 1) {
        t.build = Math.min(1, t.build + dt / TOWER.build);
        t.clank -= dt;
        if (t.clank <= 0) {
          t.clank = 0.34;
          this.audio?.hammer(this.pan(t));
          this.burst(t.d, t.l, 30 * L.U * t.build, 3, "spark");
        }
        if (t.build >= 1) this.audio?.ding();
        continue;
      }
      t.cd -= dt;
      t.retarget -= dt;
      if (t.target?.dead || (t.target && dist(t, t.target) > TOWER.range * L.U)) t.target = null;
      if (!t.target || t.retarget <= 0) {
        t.retarget = 0.3;
        t.target = this.nearestZombie(t, TOWER.range * L.U);
      }
      if (t.target) {
        const want = Math.atan2(t.target.l - t.l, t.target.d - t.d);
        const diff = ((want - t.aim + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
        t.aim += Math.sign(diff) * Math.min(Math.abs(diff), dt * 10);
        if (t.cd <= 0 && Math.abs(diff) < 0.35) this.fire(t, t.target, TOWER, true);
      }
    }
  }

  // Zombies: walk their lane to the wall (or a breach), claw at it, and once
  // inside go for the nearest soldier, tower or building.
  updateZombies(dt) {
    const L = this.layout;
    const front = L.wallD + L.wallT / 2;
    const breaches = this.segments.filter((s) => s.broken);
    for (const z of this.zombies) {
      if (z.dead) continue;
      const spec = ZOMBIES[z.type];
      z.cd -= dt;
      z.hitT = Math.max(0, z.hitT - dt);
      z.retarget -= dt;
      z.attackAnim = Math.max(0, z.attackAnim - dt * 3.5);
      const outside = z.d > L.wallD;
      let goal = null;
      let victim = null;
      let victimKind = null;

      if (outside) {
        if (z.retarget <= 0) {
          z.retarget = rand(0.35, 0.6);
          z.prey = this.soldiers.find((s) => !s.dead && s.d > L.wallD && dist(s, z) < 80 * L.U) || null;
          if (z.type === "runner") {
            let best = null;
            let score = Infinity;
            for (const seg of this.segments) {
              const sc = (seg.broken ? -2000 : seg.hp) + Math.abs(seg.lc - z.l) * 0.55;
              if (sc < score) {
                score = sc;
                best = seg;
              }
            }
            z.lane = best.lc + z.jitter * (L.segLen / 2 - z.r);
          } else {
            let near = null;
            for (const b of breaches) if (!near || Math.abs(b.lc - z.l) < Math.abs(near.lc - z.l)) near = b;
            z.lane = near && Math.abs(near.lc - z.l) < 300 * L.U ? near.lc + z.jitter * (L.segLen / 2 - z.r) : z.baseLane;
          }
        }
        if (z.prey && !z.prey.dead) {
          goal = z.prey;
          if (dist(z, z.prey) <= z.r + z.prey.r + 3 * L.U) {
            victim = z.prey;
            victimKind = "soldier";
          }
        } else {
          const seg = this.segAt(z.l);
          const aligned = Math.abs(z.l - z.lane) < L.segLen * 0.35;
          if (seg.broken && aligned) goal = { d: L.wallD - 90 * L.U, l: z.lane };
          else {
            goal = { d: front + z.r, l: z.lane };
            if (!seg.broken && z.d <= front + z.r + 1.5) {
              victim = seg;
              victimKind = "wall";
            }
          }
        }
      } else {
        if (z.retarget <= 0 || !z.target || z.target.dead) {
          z.retarget = 0.5;
          z.target = this.townTarget(z);
        }
        if (z.target) {
          goal = z.target;
          const reached = z.target.foot ? this.footGap(z, z.target, z.r + 4 * L.U).k <= 1 : dist(z, z.target) <= z.r + z.target.r + 3 * L.U;
          if (reached) {
            victim = z.target;
            victimKind = z.target.kind ? "soldier" : z.target.build !== undefined ? "tower" : "building";
          }
        }
      }

      if (victim) {
        z.face = Math.atan2((victimKind === "wall" ? z.l : victim.l) - z.l, (victimKind === "wall" ? L.wallD : victim.d) - z.d);
        if (z.cd <= 0) {
          z.cd = spec.rate * rand(0.9, 1.1);
          z.attackAnim = 1;
          this.zombieHit(z, victim, victimKind, spec);
        }
      } else if (goal) {
        const dd = goal.d - z.d;
        const dl = goal.l - z.l;
        const len = Math.hypot(dd, dl) || 1;
        const prevD = z.d;
        const step = Math.min(len, z.speed * dt);
        z.d += (dd / len) * step;
        z.l += (dl / len) * step;
        z.face = Math.atan2(dl, dd);
        z.phase += dt * (z.speed / (7 * L.U));
        this.constrainWall(z, prevD, false);
      }
      const prevD = z.d;
      z.d += z.kd * dt;
      z.l += z.kl * dt;
      const decay = Math.exp(-12 * dt);
      z.kd *= decay;
      z.kl *= decay;
      this.constrainWall(z, prevD, false);
      z.l = Math.min(L.lMax - z.r, Math.max(L.lMin + z.r, z.l));
      if (Math.random() < dt * 0.05) this.audio?.groan(this.pan(z));
    }
  }

  townTarget(z) {
    const L = this.layout;
    let best = null;
    let bestD = Infinity;
    for (const s of this.soldiers) {
      if (s.dead || s.d > L.wallD) continue;
      const d = dist(z, s);
      if (d < 120 * L.U && d < bestD) {
        bestD = d;
        best = s;
      }
    }
    if (best) return best;
    for (const t of [...this.towers, ...this.buildings]) {
      if (t.dead) continue;
      const d = dist(z, t) - t.r;
      if (d < bestD) {
        bestD = d;
        best = t;
      }
    }
    return best;
  }

  zombieHit(z, victim, kind, spec) {
    const L = this.layout;
    if (kind === "wall") {
      const dmg = spec.damage * spec.wallMultiplier;
      victim.hp -= dmg;
      victim.hitT = 0.15;
      this.burst(L.wallD + L.wallT / 2, z.l, 14 * L.U, z.type === "brute" ? 8 : 4, this.wallStone ? "dust" : "splinter");
      this.burst(L.wallD + L.wallT / 2, z.l, 14 * L.U, 2, "spark");
      this.audio?.thud(this.wallStone, this.pan(z));
      if (z.type === "brute") this.shake = Math.max(this.shake, 3);
      if (victim.hp <= 0 && !victim.broken) {
        victim.hp = 0;
        victim.broken = true;
        victim.repair = null;
        this.burst(L.wallD, victim.lc, 10 * L.U, 22, this.wallStone ? "dust" : "splinter");
        this.audio?.breach(this.pan(z));
        this.shake = 7;
        this.onEvent({ type: "breach", segment: victim.i });
      }
    } else if (kind === "soldier") {
      this.hurtSoldier(victim, spec.damage);
    } else {
      const dmg = spec.damage * spec.wallMultiplier;
      victim.hp -= dmg;
      victim.hitT = 0.15;
      this.burst(victim.d, victim.l, 18 * L.U, 4, "splinter");
      this.audio?.thud(false, this.pan(victim));
      if (victim.hp <= 0 && !victim.dead) {
        victim.hp = 0;
        victim.dead = true;
        this.shake = 6;
        this.audio?.breach(this.pan(victim));
        this.burst(victim.d, victim.l, 20 * L.U, 24, "splinter");
        this.onEvent({ type: "destroyed", building: victim.type || "tower" });
      }
    }
  }

  // Intact wall segments stop anything crossing; soldiers may also use the gate
  constrainWall(e, prevD, soldier) {
    const L = this.layout;
    const band = L.wallT / 2 + e.r;
    if (Math.abs(e.d - L.wallD) >= band) return;
    const seg = this.segAt(e.l);
    if (seg.broken || (soldier && seg.gate)) return;
    e.d = prevD >= L.wallD ? L.wallD + band : L.wallD - band;
  }

  // Where e sits relative to b's on-screen footprint ellipse (k < 1: inside)
  footGap(e, b, pad) {
    const L = this.layout;
    const [ex, ey] = L.toScreen(e.d, e.l);
    const [bx, by] = L.toScreen(b.d, b.l);
    const rx = b.foot[0] * L.U + pad;
    const ry = b.foot[1] * L.U + pad;
    const cy = by - b.foot[1] * L.U * 0.8;
    const nx = (ex - bx) / rx;
    const ny = (ey - cy) / ry;
    return { k: Math.hypot(nx, ny), nx, ny, cx: bx, cy, rx, ry };
  }

  separate() {
    const L = this.layout;
    const cell = 26 * L.U;
    const grid = new Map();
    const key = (d, l) => `${Math.floor(d / cell)},${Math.floor(l / cell)}`;
    for (const z of this.zombies) {
      const k = key(z.d, z.l);
      if (!grid.has(k)) grid.set(k, []);
      grid.get(k).push(z);
    }
    for (const z of this.zombies) {
      const cd = Math.floor(z.d / cell);
      const cl = Math.floor(z.l / cell);
      for (let i = -1; i <= 1; i++) {
        for (let j = -1; j <= 1; j++) {
          const list = grid.get(`${cd + i},${cl + j}`);
          if (!list) continue;
          for (const o of list) {
            if (o.id <= z.id) continue;
            const dd = o.d - z.d;
            const dl = o.l - z.l;
            const min = (z.r + o.r) * 0.85;
            const d2 = dd * dd + dl * dl;
            if (d2 >= min * min || d2 === 0) continue;
            const d = Math.sqrt(d2);
            const push = (min - d) / 2;
            const nd = dd / d;
            const nl = dl / d;
            const pz = z.d;
            const po = o.d;
            z.d -= nd * push;
            z.l -= nl * push;
            o.d += nd * push;
            o.l += nl * push;
            this.constrainWall(z, pz, false);
            this.constrainWall(o, po, false);
          }
        }
      }
    }
    const solids = [...this.buildings.filter((b) => !b.dead), ...this.towers];
    for (const s of this.soldiers) {
      for (const o of this.soldiers) {
        if (o.id <= s.id) continue;
        const dd = o.d - s.d;
        const dl = o.l - s.l;
        const d = Math.hypot(dd, dl);
        const min = (s.r + o.r) * 0.95;
        if (d >= min || d === 0) continue;
        const push = (min - d) / 2;
        s.d -= (dd / d) * push;
        s.l -= (dl / d) * push;
        o.d += (dd / d) * push;
        o.l += (dl / d) * push;
      }
    }
    for (const e of [...this.soldiers, ...this.zombies]) {
      for (const b of solids) {
        const g = this.footGap(e, b, e.r * 0.8);
        if (g.k >= 1 || g.k === 0) continue;
        const [d, l] = L.toColony(g.cx + (g.nx / g.k) * g.rx, g.cy + (g.ny / g.k) * g.ry);
        e.d = d;
        e.l = l;
      }
    }
    for (const z of this.zombies) {
      for (const s of this.soldiers) {
        const dd = z.d - s.d;
        const dl = z.l - s.l;
        const d = Math.hypot(dd, dl);
        const min = (z.r + s.r) * 0.9;
        if (d >= min || d === 0) continue;
        const pz = z.d;
        z.d = s.d + (dd / d) * min;
        z.l = s.l + (dl / d) * min;
        this.constrainWall(z, pz, false);
      }
    }
  }

  // --- Effects -------------------------------------------------------------

  burst(d, l, h, n, kind) {
    const U = this.layout.U;
    const colors = {
      goo: ["#4f6b2a", "#3c5220", "#6f8f3a", "#2c3a18"],
      blood: ["#7a1f1a", "#5a1512"],
      spark: ["#fff2b0", "#ffd36b", "#ffb347"],
      splinter: ["#8a5a2b", "#a8743d", "#6b4220"],
      dust: ["#9a968c", "#7d7a72", "#b5b0a4"],
    }[kind];
    for (let i = 0; i < n && this.fx.particles.length < 900; i++) {
      const a = rand(0, Math.PI * 2);
      const sp = (kind === "spark" ? rand(60, 160) : rand(25, 85)) * U;
      this.fx.particles.push({
        kind,
        d,
        l,
        h,
        vd: Math.cos(a) * sp,
        vl: Math.sin(a) * sp,
        vh: rand(20, 90) * U,
        life: kind === "spark" ? rand(0.12, 0.25) : rand(0.35, 0.8),
        max: 0.8,
        color: colors[Math.floor(Math.random() * colors.length)],
        size: (kind === "splinter" ? rand(1.5, 3) : kind === "spark" ? 1 : rand(1.2, 2.4)) * U,
        rot: rand(0, 6),
        vr: rand(-10, 10),
        grav: (kind === "spark" ? 120 : 300) * U,
      });
    }
  }

  floatText(d, l, h, text, color) {
    this.fx.floaters.push({ d, l, h, text, color, life: 1.2, max: 1.2 });
  }

  updateFx(dt) {
    const fx = this.fx;
    for (const t of fx.tracers) t.life -= dt;
    for (const f of fx.flashes) f.life -= dt;
    for (const f of fx.floaters) {
      f.life -= dt;
      f.h += dt * 22 * this.layout.U;
    }
    for (const o of fx.orders) o.life -= dt;
    for (const d of fx.decals) d.life -= dt;
    for (const p of fx.particles) {
      p.life -= dt;
      p.d += p.vd * dt;
      p.l += p.vl * dt;
      p.h += p.vh * dt;
      p.vh -= p.grav * dt;
      p.rot += p.vr * dt;
      if (p.h <= 0) {
        p.h = 0;
        if (p.bounce && Math.abs(p.vh) > 20) {
          p.vh = -p.vh * 0.35;
          p.vd *= 0.5;
          p.vl *= 0.5;
        } else {
          p.vh = 0;
          p.vd *= 0.8;
          p.vl *= 0.8;
          p.vr *= 0.8;
        }
      }
    }
    fx.tracers = fx.tracers.filter((t) => t.life > 0);
    fx.flashes = fx.flashes.filter((f) => f.life > 0);
    fx.floaters = fx.floaters.filter((f) => f.life > 0);
    fx.orders = fx.orders.filter((o) => o.life > 0);
    fx.decals = fx.decals.filter((d) => d.life > 0);
    fx.particles = fx.particles.filter((p) => p.life > 0);
  }

  // --- Commands (from the shell) ------------------------------------------

  selected() {
    return this.soldiers.filter((s) => s.selected);
  }

  soldierAt(x, y) {
    const p = this.screenToColony(x, y);
    const U = this.layout.U;
    let best = null;
    let bestD = 16 * U;
    for (const s of this.soldiers) {
      const [sx, sy] = this.layout.toScreen(s.d, s.l);
      const d = Math.hypot(sx - x, sy - 12 * U - y);
      if (d < bestD) {
        bestD = d;
        best = s;
      }
    }
    return best || (this.nearest(this.soldiers, p, 12 * U) ?? null);
  }

  zombieAt(x, y) {
    const U = this.layout.U;
    let best = null;
    let bestD = Infinity;
    for (const z of this.zombies) {
      const [zx, zy] = this.layout.toScreen(z.d, z.l);
      const d = Math.hypot(zx - x, zy - (z.type === "brute" ? 18 : 11) * U - y);
      if (d < z.r + 12 * U && d < bestD) {
        bestD = d;
        best = z;
      }
    }
    return best;
  }

  segmentAtPoint(x, y) {
    const L = this.layout;
    const p = this.screenToColony(x, y);
    // The stakes rise up the screen, which is toward the wasteland in portrait
    const dd = p.d - L.wallD;
    const back = L.wallT / 2 + 10 * L.U;
    const fwd = L.portrait ? 32 * L.U : L.wallT / 2 + 10 * L.U;
    if (dd < -back || dd > fwd) return null;
    if (p.l < L.segments[0].l0 || p.l > L.segments[L.segments.length - 1].l1) return null;
    return this.segAt(p.l);
  }

  nearest(list, p, max) {
    let best = null;
    let bestD = max;
    for (const e of list) {
      const d = dist(e, p);
      if (d < bestD) {
        bestD = d;
        best = e;
      }
    }
    return best;
  }

  selectAt(x, y, additive, double) {
    const s = this.soldierAt(x, y);
    if (s) {
      if (double) this.soldiers.forEach((o) => (o.selected = true));
      else if (additive) s.selected = !s.selected;
      else this.soldiers.forEach((o) => (o.selected = o === s));
      this.audio?.click();
      return "soldier";
    }
    const seg = this.segmentAtPoint(x, y);
    if (seg && (seg.hp < seg.max || seg.broken)) {
      this.repairSegment(seg);
      return "repair";
    }
    if (!additive) this.soldiers.forEach((o) => (o.selected = false));
    return "none";
  }

  selectBox(x0, y0, x1, y1, additive) {
    const [ax, bx] = [Math.min(x0, x1), Math.max(x0, x1)];
    const [ay, by] = [Math.min(y0, y1), Math.max(y0, y1)];
    const U = this.layout.U;
    let any = false;
    for (const s of this.soldiers) {
      const [sx, sy] = this.layout.toScreen(s.d, s.l);
      const inside = sx >= ax - 6 * U && sx <= bx + 6 * U && sy - 10 * U >= ay - 12 * U && sy - 10 * U <= by + 12 * U;
      s.selected = additive ? s.selected || inside : inside;
      any ||= inside;
    }
    if (any) this.audio?.click();
    return any;
  }

  selectAll() {
    this.soldiers.forEach((s) => (s.selected = true));
  }

  deselect() {
    this.soldiers.forEach((s) => (s.selected = false));
  }

  commandAt(x, y, attackMove = false) {
    const group = this.selected();
    if (!group.length) return false;
    const z = this.zombieAt(x, y);
    if (z && !attackMove) {
      group.forEach((s) => {
        s.focus = z;
        s.order = null;
        s.hold = false;
      });
      this.fx.orders.push({ kind: "focus", target: z, life: 0.9, max: 0.9 });
      this.audio?.chirp();
      return true;
    }
    const p = this.screenToColony(x, y);
    this.orderMove(group, p.d, p.l, attackMove ? "attack" : "move", true);
    this.fx.orders.push({ kind: attackMove ? "attack" : "move", d: p.d, l: p.l, life: 0.9, max: 0.9 });
    this.audio?.chirp();
    return true;
  }

  orderMove(group, d, l, type, formation) {
    const L = this.layout;
    const n = group.length;
    const cols = Math.ceil(Math.sqrt(n * 1.6));
    const rows = Math.ceil(n / cols);
    const gap = 24 * L.U;
    const sorted = [...group].sort((a, b) => a.l - b.l);
    sorted.forEach((s, i) => {
      const col = i % cols;
      const row = Math.floor(i / cols);
      const gd = formation ? d - (row - (rows - 1) / 2) * gap : d;
      const gl = formation ? l + (col - (Math.min(cols, n - row * cols) - 1) / 2) * gap : l;
      const td = Math.min(L.dMax - s.r, Math.max(L.dMin + s.r, gd));
      const tl = Math.min(L.lMax - s.r, Math.max(L.lMin + s.r, gl));
      s.order = { type, path: this.planPath(s, td, tl) };
      s.focus = null;
      s.hold = false;
    });
  }

  planPath(s, gd, gl) {
    const L = this.layout;
    const sideS = s.d < L.wallD ? -1 : 1;
    const sideG = gd < L.wallD ? -1 : 1;
    if (sideS === sideG) return [{ d: gd, l: gl }];
    const t = (L.wallD - s.d) / (gd - s.d || 1);
    const crossL = s.l + (gl - s.l) * t;
    let best = null;
    let score = Infinity;
    for (const seg of this.segments) {
      if (!seg.broken && !seg.gate) continue;
      const sc = Math.abs(seg.lc - crossL) + Math.abs(seg.lc - s.l) * 0.3;
      if (sc < score) {
        score = sc;
        best = seg;
      }
    }
    const off = L.wallT / 2 + s.r + 4 * L.U;
    return [
      { d: L.wallD + sideS * off, l: best.lc },
      { d: L.wallD - sideS * off, l: best.lc },
      { d: gd, l: gl },
    ];
  }

  stop() {
    const group = this.selected();
    group.forEach((s) => {
      s.order = null;
      s.focus = null;
      s.hold = true;
    });
    return group.length > 0;
  }

  canAfford(cost) {
    return this.gold >= cost.gold && this.wood >= cost.wood;
  }

  pay(cost) {
    this.gold -= cost.gold;
    this.wood -= cost.wood;
  }

  train(kind) {
    const spec = UNITS[kind];
    if (this.ended || this.command.dead) return false;
    if (this.queue.length >= 5) return this.deny("Training queue is full");
    if (!this.canAfford(spec.cost)) return this.deny(spec.cost.wood > this.wood ? "Not enough wood" : "Not enough gold");
    this.pay(spec.cost);
    this.queue.push({ kind, t: 0, total: spec.train });
    this.audio?.click();
    return true;
  }

  deny(message) {
    this.audio?.deny();
    this.onEvent({ type: "deny", message });
    return false;
  }

  repairCost(seg) {
    return seg.broken ? WALL.rebuildWood : Math.ceil((seg.max - seg.hp) * WALL.woodPerHp);
  }

  repairSegment(seg) {
    if (this.ended) return false;
    if (seg.repair) return false;
    if (!seg.broken && seg.hp >= seg.max) return false;
    const cost = this.repairCost(seg);
    if (this.wood < cost) return this.deny("Not enough wood to repair");
    this.wood -= cost;
    const total = WALL.repairTime * (seg.broken ? 1.6 : 1);
    seg.repair = { t: 0, total, rate: (seg.max - seg.hp) / total, clank: 0 };
    return true;
  }

  repairWorst() {
    const candidates = this.segments.filter((s) => !s.repair && (s.broken || s.hp < s.max));
    if (!candidates.length) return this.deny("The wall is already in good repair");
    candidates.sort((a, b) => (a.broken ? -1 : a.hp / a.max) - (b.broken ? -1 : b.hp / b.max));
    return this.repairSegment(candidates[0]);
  }

  upgradeWall() {
    if (this.wallStone || this.ended) return false;
    if (!this.canAfford(WALL.upgradeCost)) return this.deny(WALL.upgradeCost.wood > this.wood ? "Not enough wood" : "Not enough gold");
    this.pay(WALL.upgradeCost);
    this.wallStone = true;
    for (const seg of this.segments) {
      seg.max *= WALL.stoneMultiplier;
      if (!seg.broken) seg.hp *= WALL.stoneMultiplier;
      this.burst(this.layout.wallD, seg.lc, 14 * this.layout.U, 5, "dust");
    }
    this.audio?.hammer();
    setTimeout(() => this.audio?.hammer(), 140);
    setTimeout(() => this.audio?.ding(), 320);
    return true;
  }

  beginTower() {
    if (this.ended) return false;
    if (!this.canAfford(TOWER.cost)) return this.deny(TOWER.cost.wood > this.wood ? "Not enough wood" : "Not enough gold");
    this.mode = this.mode === "tower" ? null : "tower";
    return true;
  }

  towerSpotValid(p) {
    const L = this.layout;
    const r = TOWER.radius * L.U;
    if (p.d < L.towerZone[0] || p.d > L.towerZone[1]) return false;
    if (p.l < L.lMin + r + 4 || p.l > L.lMax - r - 4) return false;
    for (const b of this.buildings) if (!b.dead && dist(b, p) < b.r + r + 6 * L.U) return false;
    for (const t of this.towers) if (dist(t, p) < r * 2 + 6 * L.U) return false;
    return true;
  }

  setGhost(x, y) {
    if (this.mode !== "tower") {
      this.ghost = null;
      return;
    }
    const p = this.screenToColony(x, y);
    this.ghost = { ...p, valid: this.towerSpotValid(p) };
  }

  placeTower(x, y) {
    const p = this.screenToColony(x, y);
    if (!this.towerSpotValid(p)) return this.deny("Build watchtowers just behind the wall");
    if (!this.canAfford(TOWER.cost)) {
      this.mode = null;
      return this.deny("Not enough resources");
    }
    this.pay(TOWER.cost);
    this.towers.push({ id: nextId++, d: p.d, l: p.l, r: TOWER.radius * this.layout.U, hp: TOWER.hp, max: TOWER.hp, build: 0, clank: 0, cd: 0, aim: 0, target: null, retarget: 0, tower: true, foot: FOOTPRINTS.tower, hitT: 0, dead: false });
    this.mode = null;
    this.ghost = null;
    return true;
  }

  cancelMode() {
    if (!this.mode) return false;
    this.mode = null;
    this.ghost = null;
    return true;
  }

  snapshot() {
    const sel = this.selected();
    return {
      gold: Math.floor(this.gold),
      wood: Math.floor(this.wood),
      wave: this.wave,
      total: WAVES.total,
      endless: this.endless,
      phase: this.phase,
      countdown: Math.max(0, Math.ceil(this.countdown)),
      kills: this.kills,
      paused: this.paused,
      ended: this.ended,
      mode: this.mode,
      soldiers: this.soldiers.length,
      selected: sel.length,
      selectedSnipers: sel.filter((s) => s.kind === "sniper").length,
      selectedVets: sel.filter((s) => s.vet).length,
      zombies: this.zombies.length,
      queue: this.queue.map((j) => ({ kind: j.kind, p: j.t / j.total })),
      wallStone: this.wallStone,
      wallHp: this.segments.reduce((a, s) => a + s.hp, 0) / this.segments.reduce((a, s) => a + s.max, 0),
      breaches: this.segments.filter((s) => s.broken).length,
      damagedWall: this.segments.some((s) => s.broken || s.hp < s.max),
      command: this.command.hp / this.command.max,
      cottages: this.buildings.filter((b) => b.type === "cottage" && !b.dead).length,
      afford: {
        soldier: this.canAfford(UNITS.soldier.cost),
        sniper: this.canAfford(UNITS.sniper.cost),
        tower: this.canAfford(TOWER.cost),
        upgrade: this.canAfford(WALL.upgradeCost),
      },
    };
  }
}
