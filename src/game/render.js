import { TOWER, UNITS } from "./config";

// Draws the colony with Canvas 2D. Everything is procedural: no images.
// World entities are depth-sorted by screen y so the 2.5D sprites overlap
// correctly; lights are added on top of a dusk tint.

const TAU = Math.PI * 2;
export const BUILDING_SCALE = 1.2;
export const UNIT_SCALE = 1.14;

function rng(seed) {
  let s = seed >>> 0 || 1;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}

function hash(n) {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}

function shade(hex, f) {
  const n = parseInt(hex.slice(1), 16);
  const ch = (v) => Math.max(0, Math.min(255, Math.round(f < 0 ? v * (1 + f) : v + (255 - v) * f)));
  return `rgb(${ch(n >> 16)}, ${ch((n >> 8) & 255)}, ${ch(n & 255)})`;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function createRenderer() {
  let ground = null;
  let groundKey = "";
  let props = { lamps: [] };
  let fogTex = null;
  let fog = [];
  let ambient = [];
  let emitT = 0;

  function screenAngle(L, a) {
    return L.portrait ? Math.atan2(-Math.cos(a), Math.sin(a)) : a;
  }

  // --- Ground ---------------------------------------------------------------

  function buildGround(L, dpr) {
    const { W, H, U } = L;
    const c = document.createElement("canvas");
    c.width = Math.ceil(W * dpr);
    c.height = Math.ceil(H * dpr);
    const g = c.getContext("2d");
    g.scale(dpr, dpr);
    const R = rng(7);
    const S = L.toScreen;
    const rectC = (d0, d1, l0, l1) => {
      const [x0, y0] = S(d0, l0);
      const [x1, y1] = S(d1, l1);
      return [Math.min(x0, x1), Math.min(y0, y1), Math.abs(x1 - x0), Math.abs(y1 - y0)];
    };
    const inTown = (x, y) => L.toColony(x, y)[0] < L.wallD;

    // Wasteland, darkening toward the fog
    const [wx0, wy0] = S(L.wallD, 0);
    const [wx1, wy1] = S(L.dMax + 40, 0);
    const wg = L.portrait ? g.createLinearGradient(0, wy0, 0, wy1) : g.createLinearGradient(wx0, 0, wx1, 0);
    wg.addColorStop(0, "#2f2b23");
    wg.addColorStop(0.55, "#26231d");
    wg.addColorStop(1, "#1a1915");
    g.fillStyle = wg;
    g.fillRect(0, 0, W, H);

    // Town ground
    const town = rectC(L.dMin - 200, L.wallD, -200, Math.max(W, H) + 200);
    const tg = L.portrait ? g.createLinearGradient(0, H, 0, town[1]) : g.createLinearGradient(0, 0, town[2], 0);
    tg.addColorStop(0, "#353b26");
    tg.addColorStop(1, "#3f4429");
    g.fillStyle = tg;
    g.fillRect(...town);

    // Speckle texture
    const speck = (n, colors, sizeMin, sizeMax, where) => {
      for (let i = 0; i < n; i++) {
        const x = R() * W;
        const y = R() * H;
        if (where && where(x, y) === false) continue;
        g.fillStyle = colors[Math.floor(R() * colors.length)];
        const s = (sizeMin + R() * (sizeMax - sizeMin)) * U;
        g.fillRect(x, y, s, s * (0.6 + R() * 0.6));
      }
    };
    g.globalAlpha = 0.5;
    speck(5200, ["#4a5032", "#2e3320", "#454b2d", "#525836"], 0.8, 2.2, (x, y) => inTown(x, y));
    speck(5200, ["#3a352b", "#1f1d18", "#2c2822", "#454036"], 0.8, 2.4, (x, y) => !inTown(x, y));
    g.globalAlpha = 1;

    // Grass tufts in town
    g.strokeStyle = "rgba(96, 110, 62, 0.55)";
    g.lineWidth = 1;
    for (let i = 0; i < 520; i++) {
      const x = R() * W;
      const y = R() * H;
      if (!inTown(x, y)) continue;
      for (let k = -1; k <= 1; k++) {
        g.beginPath();
        g.moveTo(x + k * 1.5 * U, y);
        g.lineTo(x + k * 2.6 * U, y - (2.5 + R() * 2.5) * U);
        g.stroke();
      }
    }

    // Wasteland cracks
    g.strokeStyle = "rgba(10, 9, 7, 0.45)";
    g.lineWidth = 1.1;
    for (let i = 0; i < 70; i++) {
      let x = R() * W;
      let y = R() * H;
      if (inTown(x, y)) continue;
      g.beginPath();
      g.moveTo(x, y);
      for (let k = 0; k < 5; k++) {
        x += (R() - 0.5) * 26 * U;
        y += (R() - 0.5) * 26 * U;
        g.lineTo(x, y);
      }
      g.stroke();
    }

    // Craters and rocks
    for (let i = 0; i < 16; i++) {
      const d = L.wallD + 60 * U + R() * (L.dMax - L.wallD);
      const l = L.lMin + R() * (L.lMax - L.lMin);
      const [x, y] = S(d, l);
      const r = (8 + R() * 16) * U;
      g.fillStyle = "rgba(12, 11, 9, 0.55)";
      g.beginPath();
      g.ellipse(x, y, r, r * 0.55, 0, 0, TAU);
      g.fill();
      g.strokeStyle = "rgba(90, 82, 66, 0.35)";
      g.lineWidth = 1.5 * U;
      g.beginPath();
      g.ellipse(x, y - r * 0.08, r * 1.08, r * 0.6, 0, Math.PI * 1.05, Math.PI * 1.95);
      g.stroke();
    }
    for (let i = 0; i < 40; i++) {
      const d = L.wallD + 40 * U + R() * (L.dMax - L.wallD);
      const l = L.lMin + R() * (L.lMax - L.lMin);
      const [x, y] = S(d, l);
      const r = (2 + R() * 4.5) * U;
      g.fillStyle = "rgba(0,0,0,0.35)";
      g.beginPath();
      g.ellipse(x + r * 0.3, y + r * 0.2, r, r * 0.5, 0, 0, TAU);
      g.fill();
      g.fillStyle = "#57534a";
      g.beginPath();
      g.ellipse(x, y - r * 0.2, r, r * 0.65, 0, 0, TAU);
      g.fill();
      g.fillStyle = "rgba(160, 150, 130, 0.35)";
      g.beginPath();
      g.ellipse(x - r * 0.25, y - r * 0.45, r * 0.5, r * 0.25, 0, 0, TAU);
      g.fill();
    }

    // Dead trees in the wasteland
    for (let i = 0; i < 9; i++) {
      const d = L.wallD + 90 * U + R() * (L.dMax - L.wallD - 60 * U);
      const l = L.lMin + 20 + R() * (L.lMax - L.lMin - 40);
      const [x, y] = S(d, l);
      const h = (26 + R() * 22) * U;
      g.fillStyle = "rgba(0,0,0,0.3)";
      g.beginPath();
      g.ellipse(x + 3 * U, y + 1, 9 * U, 3 * U, 0, 0, TAU);
      g.fill();
      g.strokeStyle = "#1b1813";
      g.lineCap = "round";
      const branch = (bx, by, ang, len, w, depth) => {
        const ex = bx + Math.cos(ang) * len;
        const ey = by + Math.sin(ang) * len;
        g.lineWidth = w;
        g.beginPath();
        g.moveTo(bx, by);
        g.lineTo(ex, ey);
        g.stroke();
        if (depth > 0) {
          branch(ex, ey, ang - 0.5 - R() * 0.4, len * 0.62, w * 0.6, depth - 1);
          branch(ex, ey, ang + 0.4 + R() * 0.4, len * 0.58, w * 0.6, depth - 1);
        }
      };
      branch(x, y, -Math.PI / 2 + (R() - 0.5) * 0.3, h * 0.55, 3.2 * U, 3);
    }

    // Trampled mud outside the wall, a walkway inside it
    const mud = rectC(L.wallD, L.wallD + 46 * U, L.lMin - 20, L.lMax + 20);
    const mg = L.portrait ? g.createLinearGradient(0, mud[1] + mud[3], 0, mud[1]) : g.createLinearGradient(mud[0], 0, mud[0] + mud[2], 0);
    mg.addColorStop(0, "rgba(22, 19, 15, 0.85)");
    mg.addColorStop(1, "rgba(22, 19, 15, 0)");
    g.fillStyle = mg;
    g.fillRect(...mud);
    const walk = rectC(L.wallD - 58 * U, L.wallD, L.lMin - 20, L.lMax + 20);
    const kg = L.portrait ? g.createLinearGradient(0, walk[1], 0, walk[1] + walk[3]) : g.createLinearGradient(walk[0], 0, walk[0] + walk[2], 0);
    kg.addColorStop(0, "rgba(84, 72, 52, 0)");
    kg.addColorStop(1, "rgba(84, 72, 52, 0.55)");
    g.fillStyle = kg;
    g.fillRect(...walk);

    // Roads: gate to the Command Center, then lanes to the cottages
    const gate = L.segments.find((s) => s.gate);
    const cmd = L.buildings[0];
    const road = (pts, w, color, stones) => {
      g.strokeStyle = color;
      g.lineWidth = w;
      g.lineCap = "round";
      g.lineJoin = "round";
      g.beginPath();
      pts.forEach(([d, l], i) => {
        const [x, y] = S(d, l);
        if (i) g.lineTo(x, y);
        else g.moveTo(x, y);
      });
      g.stroke();
      if (!stones) return;
      for (let i = 0; i < pts.length - 1; i++) {
        const [a, b] = [S(...pts[i]), S(...pts[i + 1])];
        const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
        for (let k = 0; k < len / (4 * U); k++) {
          const t = R();
          const px = a[0] + (b[0] - a[0]) * t + (R() - 0.5) * w * 0.8;
          const py = a[1] + (b[1] - a[1]) * t + (R() - 0.5) * w * 0.8;
          g.fillStyle = R() < 0.5 ? "rgba(140, 128, 108, 0.55)" : "rgba(98, 88, 72, 0.6)";
          g.beginPath();
          g.ellipse(px, py, 2.4 * U, 1.6 * U, 0, 0, TAU);
          g.fill();
        }
      }
    };
    road([[L.wallD + 30 * U, gate.lc], [cmd.d + 10 * U, gate.lc], [cmd.d, cmd.l]], 28 * U, "rgba(74, 64, 48, 0.9)", true);
    L.buildings.slice(1).forEach((b) => road([[cmd.d, cmd.l], [b.d, cmd.l + (b.l - cmd.l) * 0.5], [b.d, b.l]], 10 * U, "rgba(70, 58, 40, 0.55)", false));

    // Garden plots by the rear cottages
    L.buildings.slice(1, 3).forEach((b) => {
      const side = b.l < L.lMid ? 1 : -1;
      const [x, y] = S(b.d + 4 * U, b.l + side * 44 * U);
      g.fillStyle = "rgba(52, 40, 26, 0.75)";
      g.fillRect(x - 16 * U, y - 9 * U, 32 * U, 18 * U);
      g.strokeStyle = "rgba(90, 120, 58, 0.85)";
      g.lineWidth = 2 * U;
      for (let k = 0; k < 4; k++) {
        g.beginPath();
        g.moveTo(x - 13 * U, y - 6 * U + k * 4.2 * U);
        g.lineTo(x + 13 * U, y - 6 * U + k * 4.2 * U);
        g.setLineDash([2 * U, 2 * U]);
        g.stroke();
      }
      g.setLineDash([]);
    });

    // Trees around the town's edge
    const trees = [];
    for (let i = 0; i < 14; i++) {
      const d = L.dMin + R() * (L.townDepth * 0.9);
      const l = R() < 0.5 ? L.lMin + R() * 50 * U : L.lMax - R() * 50 * U;
      const ok = L.buildings.every((b) => Math.hypot(b.d - d, b.l - l) > 60 * U);
      if (ok) trees.push(S(d, l));
    }
    if (L.portrait) for (let i = 0; i < 6; i++) trees.push([R() * W, H - L.panel - R() * 20 * U]);
    trees.sort((a, b) => a[1] - b[1]).forEach(([x, y]) => {
      const r = (10 + R() * 6) * U;
      g.fillStyle = "rgba(0,0,0,0.35)";
      g.beginPath();
      g.ellipse(x + r * 0.4, y + 2, r * 1.1, r * 0.45, 0, 0, TAU);
      g.fill();
      g.fillStyle = "#3a2a1a";
      g.fillRect(x - 1.5 * U, y - r * 0.9, 3 * U, r * 0.9);
      const cg = g.createRadialGradient(x - r * 0.35, y - r * 1.7, r * 0.2, x, y - r * 1.3, r * 1.1);
      cg.addColorStop(0, "#5d6b38");
      cg.addColorStop(1, "#27301a");
      g.fillStyle = cg;
      g.beginPath();
      g.arc(x, y - r * 1.35, r, 0, TAU);
      g.arc(x - r * 0.6, y - r * 1.0, r * 0.65, 0, TAU);
      g.arc(x + r * 0.6, y - r * 1.05, r * 0.7, 0, TAU);
      g.fill();
    });

    // Crates, barrels and lamp posts around the square
    const lamps = [];
    const prop = (d, l, kind) => {
      const [x, y] = S(d, l);
      g.fillStyle = "rgba(0,0,0,0.35)";
      g.beginPath();
      g.ellipse(x + 2 * U, y + 1, 6 * U, 2.4 * U, 0, 0, TAU);
      g.fill();
      if (kind === "barrel") {
        g.fillStyle = "#6b4526";
        roundRect(g, x - 4 * U, y - 10 * U, 8 * U, 10 * U, 2 * U);
        g.fill();
        g.fillStyle = "#8a5d34";
        g.beginPath();
        g.ellipse(x, y - 10 * U, 4 * U, 1.6 * U, 0, 0, TAU);
        g.fill();
        g.strokeStyle = "#b08a3a";
        g.lineWidth = 0.9 * U;
        g.strokeRect(x - 4 * U, y - 7.5 * U, 8 * U, 0.1);
        g.strokeRect(x - 4 * U, y - 3 * U, 8 * U, 0.1);
      } else if (kind === "crate") {
        g.fillStyle = "#7a5530";
        g.fillRect(x - 5 * U, y - 9 * U, 10 * U, 9 * U);
        g.fillStyle = "#94693c";
        g.fillRect(x - 5 * U, y - 12 * U, 10 * U, 3 * U);
        g.strokeStyle = "#4a321a";
        g.lineWidth = 0.9 * U;
        g.strokeRect(x - 5 * U, y - 9 * U, 10 * U, 9 * U);
        g.beginPath();
        g.moveTo(x - 5 * U, y - 9 * U);
        g.lineTo(x + 5 * U, y);
        g.stroke();
      } else {
        g.strokeStyle = "#1e1e1c";
        g.lineWidth = 1.6 * U;
        g.beginPath();
        g.moveTo(x, y);
        g.lineTo(x, y - 26 * U);
        g.stroke();
        g.fillStyle = "#b08a3a";
        g.fillRect(x - 2.5 * U, y - 31 * U, 5 * U, 5 * U);
        g.fillStyle = "#ffd88a";
        g.fillRect(x - 1.6 * U, y - 30 * U, 3.2 * U, 3.2 * U);
        lamps.push([x, y - 28.5 * U]);
      }
    };
    prop(cmd.d + 34 * U, cmd.l - 54 * U, "lamp");
    prop(cmd.d + 34 * U, cmd.l + 54 * U, "lamp");
    prop(L.wallD - 40 * U, gate.lc - 36 * U, "lamp");
    prop(L.wallD - 40 * U, gate.lc + 36 * U, "lamp");
    prop(cmd.d - 30 * U, cmd.l + 62 * U, "crate");
    prop(cmd.d - 22 * U, cmd.l + 70 * U, "barrel");
    prop(cmd.d - 36 * U, cmd.l - 60 * U, "barrel");
    prop(L.wallD - 70 * U, gate.lc + 70 * U, "crate");
    prop(L.wallD - 64 * U, gate.lc + 80 * U, "crate");
    prop(L.wallD - 72 * U, gate.lc - 76 * U, "barrel");

    return { canvas: c, lamps };
  }

  function makeFogTex() {
    const c = document.createElement("canvas");
    c.width = c.height = 256;
    const g = c.getContext("2d");
    const R = rng(11);
    for (let i = 0; i < 22; i++) {
      const a = R() * TAU;
      const rr = R() * 50;
      const x = 128 + Math.cos(a) * rr;
      const y = 128 + Math.sin(a) * rr;
      const r = 30 + R() * 40;
      const gr = g.createRadialGradient(x, y, 0, x, y, r);
      gr.addColorStop(0, "rgba(255,255,255,0.2)");
      gr.addColorStop(1, "rgba(255,255,255,0)");
      g.fillStyle = gr;
      g.beginPath();
      g.arc(x, y, r, 0, TAU);
      g.fill();
    }
    return c;
  }

  // --- Sprites --------------------------------------------------------------

  function drawShadow(ctx, x, y, rx, ry, a = 0.32) {
    ctx.fillStyle = `rgba(0,0,0,${a})`;
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0, 0, TAU);
    ctx.fill();
  }

  function drawSoldier(ctx, L, s, x, y, t) {
    const U = L.U * UNIT_SCALE;
    const sniper = s.kind === "sniper";
    const a = screenAngle(L, s.aim);
    const face = Math.cos(a) >= 0 ? 1 : -1;
    const coat = sniper ? "#4a4a2c" : "#34465c";
    const step = s.moving ? Math.sin(s.walk) : 0;
    const bob = s.moving ? Math.abs(Math.cos(s.walk)) * 1.1 * U : 0;

    drawShadow(ctx, x, y, 8.5 * U, 3.2 * U);
    if (s.selected) {
      ctx.strokeStyle = "#5dff7a";
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.ellipse(x, y, 12 * U, 5 * U, 0, 0, TAU);
      ctx.stroke();
      ctx.strokeStyle = "rgba(93,255,122,0.25)";
      ctx.lineWidth = 3.5;
      ctx.stroke();
    }

    // Legs
    ctx.strokeStyle = "#22241f";
    ctx.lineWidth = 2.4 * U;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(x - 2 * U, y - 8 * U);
    ctx.lineTo(x - 2 * U + step * 2.6 * U, y - 0.6 * U);
    ctx.moveTo(x + 2 * U, y - 8 * U);
    ctx.lineTo(x + 2 * U - step * 2.6 * U, y - 0.6 * U);
    ctx.stroke();

    const by = y - bob;
    const rifleBehind = Math.sin(a) < -0.2;
    const drawRifle = () => {
      ctx.save();
      ctx.translate(x + face * 1.5 * U, by - 15 * U);
      ctx.rotate(a);
      const kick = -s.recoil * 2.2 * U;
      ctx.fillStyle = coat;
      ctx.strokeStyle = shade(coat, -0.35);
      ctx.lineWidth = 3 * U;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(7 * U + kick, 0.5 * U);
      ctx.stroke();
      ctx.fillStyle = "#6b4526";
      ctx.fillRect(-3 * U + kick, -1.3 * U, 9 * U, 2.6 * U);
      ctx.strokeStyle = "#2a2a2a";
      ctx.lineWidth = 1.7 * U;
      ctx.beginPath();
      ctx.moveTo(5 * U + kick, 0);
      ctx.lineTo((sniper ? 22 : 17) * U + kick, 0);
      ctx.stroke();
      if (sniper) {
        ctx.fillStyle = "#c9963f";
        ctx.fillRect(6 * U + kick, -3.2 * U, 7 * U, 1.8 * U);
      }
      ctx.fillStyle = "#e0b48c";
      ctx.beginPath();
      ctx.arc(6.5 * U + kick, 0.8 * U, 1.4 * U, 0, TAU);
      ctx.fill();
      ctx.restore();
    };
    if (rifleBehind) drawRifle();

    // Trench coat
    const hit = s.hitT > 0;
    ctx.fillStyle = hit ? "#e8d0c8" : coat;
    ctx.beginPath();
    ctx.moveTo(x - 5.5 * U, by - 19 * U);
    ctx.lineTo(x + 5.5 * U, by - 19 * U);
    ctx.lineTo(x + 6.5 * U, by - 5.5 * U);
    ctx.lineTo(x - 6.5 * U, by - 5.5 * U);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "rgba(0,0,0,0.22)";
    ctx.fillRect(x + face * 1 * U - (face < 0 ? 5.5 * U : 0), by - 19 * U, 5.5 * U, 13.5 * U);
    ctx.strokeStyle = "#c9963f";
    ctx.lineWidth = 1.1 * U;
    ctx.beginPath();
    ctx.moveTo(x - 6 * U, by - 10 * U);
    ctx.lineTo(x + 6 * U, by - 10 * U);
    ctx.stroke();
    ctx.fillStyle = "#e8c06a";
    ctx.fillRect(x - 1 * U, by - 11 * U, 2 * U, 2 * U);
    // Bandolier
    ctx.strokeStyle = "rgba(60,40,20,0.9)";
    ctx.lineWidth = 1.2 * U;
    ctx.beginPath();
    ctx.moveTo(x - 5 * U, by - 18 * U);
    ctx.lineTo(x + 5 * U, by - 11 * U);
    ctx.stroke();

    // Head and brass helmet (snipers: wide hat and goggles)
    ctx.fillStyle = "#e0b48c";
    ctx.beginPath();
    ctx.arc(x, by - 22.5 * U, 3.6 * U, 0, TAU);
    ctx.fill();
    if (sniper) {
      ctx.fillStyle = "#2c2a22";
      ctx.beginPath();
      ctx.ellipse(x, by - 24.5 * U, 7 * U, 2 * U, 0, 0, TAU);
      ctx.fill();
      ctx.fillRect(x - 3.6 * U, by - 29 * U, 7.2 * U, 4.6 * U);
      ctx.fillStyle = "#c9963f";
      ctx.fillRect(x - 3.6 * U, by - 25.8 * U, 7.2 * U, 1.1 * U);
      ctx.fillStyle = "#9fd0e0";
      ctx.beginPath();
      ctx.arc(x + face * 1.6 * U, by - 22.6 * U, 1.2 * U, 0, TAU);
      ctx.fill();
    } else {
      const hg = ctx.createRadialGradient(x - 1.5 * U, by - 27 * U, 0.5 * U, x, by - 24.5 * U, 5 * U);
      hg.addColorStop(0, "#ffe39a");
      hg.addColorStop(0.5, "#c9963f");
      hg.addColorStop(1, "#6e4a16");
      ctx.fillStyle = hg;
      ctx.beginPath();
      ctx.ellipse(x, by - 24 * U, 4.6 * U, 4.2 * U, 0, Math.PI, 0);
      ctx.fill();
      ctx.fillStyle = "#7a5520";
      ctx.beginPath();
      ctx.ellipse(x, by - 24 * U, 6 * U, 1.3 * U, 0, 0, TAU);
      ctx.fill();
      ctx.fillStyle = "#ffe39a";
      ctx.fillRect(x - 0.6 * U, by - 29.6 * U, 1.2 * U, 1.8 * U);
    }
    if (!rifleBehind) drawRifle();

    if (s.vet) drawStar(ctx, x - 7 * U, by - 31 * U, 3 * U);
    if (s.hold) {
      ctx.fillStyle = "rgba(255, 210, 120, 0.9)";
      ctx.fillRect(x + 5 * U, by - 32 * U, 1.4 * U, 4 * U);
      ctx.fillRect(x + 7.4 * U, by - 32 * U, 1.4 * U, 4 * U);
    }
  }

  function drawStar(ctx, x, y, r) {
    ctx.fillStyle = "#ffd25e";
    ctx.strokeStyle = "#7a5212";
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const rr = i % 2 ? r * 0.45 : r;
      const a = -Math.PI / 2 + (i * Math.PI) / 5;
      ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  const ZLOOK = {
    walker: { skin: "#86a36c", cloth: "#5b4f3e", scale: 1, gait: 1 },
    runner: { skin: "#93b06f", cloth: "#4a5058", scale: 0.92, gait: 1.8 },
    brute: { skin: "#7a9864", cloth: "#2e2c2a", scale: 1.65, gait: 0.8 },
  };

  function drawZombie(ctx, L, z, x, y, t) {
    const U = L.U * UNIT_SCALE;
    const look = ZLOOK[z.type];
    const k = U * look.scale;
    const a = screenAngle(L, z.face);
    const face = Math.cos(a) >= 0 ? 1 : -1;
    const flash = z.hitT > 0;
    const skin = flash ? "#f4ffe8" : look.skin;
    const cloth = flash ? "#e8e8e8" : look.cloth;
    const ph = z.phase * look.gait;
    const lean = face * (z.type === "runner" ? 2.5 : 1.5) * k;

    drawShadow(ctx, x, y, 8 * k, 3 * k, 0.36);
    // Legs: a shamble, one dragging
    ctx.strokeStyle = flash ? "#ddd" : "#2b2a24";
    ctx.lineWidth = 2.3 * k;
    ctx.lineCap = "round";
    const s1 = Math.sin(ph) * 2.6 * k;
    const s2 = Math.sin(ph + Math.PI) * (z.type === "walker" ? 1.2 : 2.6) * k;
    ctx.beginPath();
    ctx.moveTo(x - 2 * k, y - 8 * k);
    ctx.lineTo(x - 2 * k + s1 * face, y - 0.5 * k);
    ctx.moveTo(x + 2 * k, y - 8 * k);
    ctx.lineTo(x + 2 * k + s2 * face, y - 0.5 * k);
    ctx.stroke();

    const by = y - Math.abs(Math.sin(ph)) * 0.8 * k;
    // Body, hunched forward
    ctx.fillStyle = cloth;
    ctx.beginPath();
    ctx.moveTo(x - 5 * k + lean * 0.4, by - 18 * k);
    ctx.lineTo(x + 5 * k + lean * 0.4, by - 18 * k);
    ctx.lineTo(x + 5.5 * k, by - 7 * k);
    ctx.lineTo(x - 5.5 * k, by - 7 * k);
    ctx.closePath();
    ctx.fill();
    if (z.type === "brute") {
      // A ruined executive: suit, shirt, red tie, huge shoulders
      ctx.fillStyle = flash ? "#fff" : "#d9d4c4";
      ctx.beginPath();
      ctx.moveTo(x - 1.6 * k + lean * 0.4, by - 18 * k);
      ctx.lineTo(x + 1.6 * k + lean * 0.4, by - 18 * k);
      ctx.lineTo(x, by - 11 * k);
      ctx.fill();
      ctx.fillStyle = flash ? "#fff" : "#9b1c1c";
      ctx.fillRect(x - 0.7 * k + lean * 0.3, by - 17 * k, 1.4 * k, 6 * k);
      ctx.fillStyle = cloth;
      ctx.beginPath();
      ctx.ellipse(x - 5 * k + lean * 0.4, by - 17 * k, 3.4 * k, 2.6 * k, 0, 0, TAU);
      ctx.ellipse(x + 5 * k + lean * 0.4, by - 17 * k, 3.4 * k, 2.6 * k, 0, 0, TAU);
      ctx.fill();
    } else {
      ctx.fillStyle = "rgba(0,0,0,0.25)";
      ctx.beginPath();
      ctx.moveTo(x - 5.5 * k, by - 7 * k);
      ctx.lineTo(x - 3 * k, by - 10 * k);
      ctx.lineTo(x - 1 * k, by - 7 * k);
      ctx.lineTo(x + 2 * k, by - 9.5 * k);
      ctx.lineTo(x + 5.5 * k, by - 7 * k);
      ctx.fill();
    }

    // Arms reaching toward the target, clawing when attacking
    const reach = 7 * k + z.attackAnim * 4 * k;
    const sway = Math.sin(ph * 0.7) * 1.4 * k;
    ctx.strokeStyle = skin;
    ctx.lineWidth = 2 * k;
    ctx.beginPath();
    const sx = x + lean * 0.4;
    ctx.moveTo(sx + face * 2 * k, by - 16 * k);
    ctx.lineTo(sx + Math.cos(a) * reach + face * 2 * k, by - 15 * k + Math.sin(a) * reach * 0.6 + sway - z.attackAnim * 3 * k);
    ctx.moveTo(sx - face * 1 * k, by - 16.5 * k);
    ctx.lineTo(sx + Math.cos(a) * reach * 0.9 - face * 1 * k, by - 14 * k + Math.sin(a) * reach * 0.6 - sway);
    ctx.stroke();

    // Head
    const hx = x + lean;
    const hy = by - (z.type === "brute" ? 21 : 21.5) * k;
    ctx.fillStyle = skin;
    ctx.beginPath();
    ctx.arc(hx, hy, (z.type === "brute" ? 3.2 : 3.5) * k, 0, TAU);
    ctx.fill();
    ctx.fillStyle = "rgba(40,50,30,0.5)";
    ctx.beginPath();
    ctx.arc(hx - face * 1 * k, hy - 1.4 * k, 1.6 * k, 0, TAU);
    ctx.fill();
    ctx.fillStyle = "#e9ff9c";
    ctx.fillRect(hx + face * 1.1 * k - 0.5 * k, hy - 0.6 * k, 1.1 * k, 1.1 * k);
    ctx.fillRect(hx + face * 2.6 * k - 0.5 * k, hy - 0.6 * k, 1 * k, 1 * k);
  }

  function drawWallPost(ctx, L, seg, l, k, t, stone) {
    const U = L.U;
    const [x, y] = L.toScreen(L.wallD, l);
    const ratio = seg.hp / seg.max;
    const hv = hash(seg.i * 131 + k);
    const shakeOff = seg.hitT > 0 ? Math.sin(t * 90 + k) * 1.4 * U : 0;
    const px = x + (L.portrait ? 0 : shakeOff);
    const py = y + (L.portrait ? shakeOff * 0.5 : 0);
    const repairing = seg.repair && seg.broken;

    if (seg.broken && !repairing) {
      if (hv < 0.55) {
        const h = (3 + hv * 6) * U;
        ctx.fillStyle = stone ? "#6f6b62" : "#5a3c20";
        ctx.beginPath();
        ctx.moveTo(px - 3.5 * U, py);
        ctx.lineTo(px - 3.5 * U, py - h);
        ctx.lineTo(px - 1 * U, py - h - 2 * U);
        ctx.lineTo(px + 1.5 * U, py - h + 1 * U);
        ctx.lineTo(px + 3.5 * U, py - h - 1.5 * U);
        ctx.lineTo(px + 3.5 * U, py);
        ctx.fill();
      }
      return;
    }
    let h = (stone ? 24 : 26) * U;
    let alpha = 1;
    if (repairing) {
      h *= 0.25 + 0.75 * (seg.repair.t / seg.repair.total);
      alpha = 0.85;
    }
    let lean = 0;
    let snapped = false;
    if (!repairing && ratio < 0.42 && hv < 0.5) {
      h *= 0.5 + hv * 0.4;
      snapped = true;
      lean = (hv - 0.25) * 0.5;
    }
    const w = L.portrait ? 9 * U : L.wallT;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(px, py);
    ctx.rotate(lean * 0.3);
    if (stone) {
      const merlon = k % 2 === 0;
      const top = merlon ? h : h * 0.78;
      const g = ctx.createLinearGradient(-w / 2, 0, w / 2, 0);
      g.addColorStop(0, "#938d81");
      g.addColorStop(1, "#5c5850");
      ctx.fillStyle = g;
      ctx.fillRect(-w / 2, -top, w, top);
      ctx.fillStyle = "#aaa498";
      ctx.fillRect(-w / 2, -top, w, 2.4 * U);
      ctx.strokeStyle = "rgba(40,36,30,0.55)";
      ctx.lineWidth = 0.8;
      for (let r = 1; r < 4; r++) {
        ctx.beginPath();
        ctx.moveTo(-w / 2, -top + r * (top / 4));
        ctx.lineTo(w / 2, -top + r * (top / 4));
        ctx.stroke();
      }
      ctx.strokeRect(-w / 2, -top, w, top);
    } else {
      const g = ctx.createLinearGradient(-w / 2, 0, w / 2, 0);
      const base = seg.gate ? "#5e3d1e" : "#8a5a2e";
      g.addColorStop(0, shade(base, 0.25));
      g.addColorStop(0.55, base);
      g.addColorStop(1, shade(base, -0.4));
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(-w / 2, 0);
      ctx.lineTo(-w / 2, -h + (snapped ? 0 : 3 * U));
      if (snapped) {
        ctx.lineTo(-w / 4, -h - 2 * U);
        ctx.lineTo(0, -h + 1.5 * U);
        ctx.lineTo(w / 4, -h - 1.5 * U);
      } else ctx.lineTo(0, -h - 3 * U);
      ctx.lineTo(w / 2, -h + (snapped ? 0 : 3 * U));
      ctx.lineTo(w / 2, 0);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = "rgba(30, 18, 8, 0.75)";
      ctx.lineWidth = 0.9;
      ctx.stroke();
      // Lashings, or iron bands and rivets on the gate
      ctx.strokeStyle = seg.gate ? "#2a2826" : "rgba(50, 34, 18, 0.9)";
      ctx.lineWidth = (seg.gate ? 2 : 1.1) * U;
      [0.3, 0.68].forEach((f) => {
        if (h * f > h - 2 * U) return;
        ctx.beginPath();
        ctx.moveTo(-w / 2, -h * f);
        ctx.lineTo(w / 2, -h * f);
        ctx.stroke();
      });
      if (seg.gate) {
        ctx.fillStyle = "#d8a84c";
        ctx.fillRect(-0.7 * U, -h * 0.3 - 0.7 * U, 1.4 * U, 1.4 * U);
        ctx.fillRect(-0.7 * U, -h * 0.68 - 0.7 * U, 1.4 * U, 1.4 * U);
      }
    }
    if (!repairing && ratio < 0.7 && hv > 0.45) {
      ctx.strokeStyle = "rgba(15, 10, 5, 0.85)";
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.moveTo(-w * 0.2, -h * 0.85);
      ctx.lineTo(w * 0.15, -h * 0.65);
      ctx.lineTo(-w * 0.1, -h * 0.45);
      ctx.lineTo(w * 0.2, -h * 0.3);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawGateTower(ctx, L, l, stone) {
    const U = L.U;
    const [x, y] = L.toScreen(L.wallD, l);
    const w = L.portrait ? 12 * U : L.wallT + 6 * U;
    const h = 40 * U;
    drawShadow(ctx, x + 3 * U, y + 1, w * 0.8, 3 * U);
    const g = ctx.createLinearGradient(x - w / 2, 0, x + w / 2, 0);
    g.addColorStop(0, stone ? "#8e887c" : "#7a5230");
    g.addColorStop(1, stone ? "#4f4b44" : "#3f2814");
    ctx.fillStyle = g;
    ctx.fillRect(x - w / 2, y - h, w, h);
    ctx.fillStyle = "#3b2a22";
    ctx.beginPath();
    ctx.moveTo(x - w / 2 - 3 * U, y - h);
    ctx.lineTo(x, y - h - 12 * U);
    ctx.lineTo(x + w / 2 + 3 * U, y - h);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#c9963f";
    ctx.fillRect(x - w / 2, y - h + 2 * U, w, 1.5 * U);
    ctx.fillStyle = "#ffcf73";
    ctx.fillRect(x - 1.5 * U, y - h + 6 * U, 3 * U, 4 * U);
  }

  function drawCommand(ctx, L, b, x, y, t) {
    const U = L.U * BUILDING_SCALE;
    if (b.dead) {
      drawRubble(ctx, x, y, 44 * U, U, t, true);
      return;
    }
    drawShadow(ctx, x + 8 * U, y + 2 * U, 54 * U, 13 * U, 0.38);
    // Front face: dressed stone
    const fg = ctx.createLinearGradient(0, y - 30 * U, 0, y);
    fg.addColorStop(0, "#968b7a");
    fg.addColorStop(1, "#665d50");
    ctx.fillStyle = fg;
    ctx.fillRect(x - 40 * U, y - 30 * U, 80 * U, 30 * U);
    ctx.strokeStyle = "rgba(40, 34, 26, 0.45)";
    ctx.lineWidth = 0.8;
    for (let r = 0; r < 4; r++) {
      const yy = y - 30 * U + r * 7.5 * U;
      ctx.beginPath();
      ctx.moveTo(x - 40 * U, yy);
      ctx.lineTo(x + 40 * U, yy);
      ctx.stroke();
      for (let c = 0; c < 8; c++) {
        const xx = x - 40 * U + (c + (r % 2) * 0.5) * 10 * U;
        ctx.beginPath();
        ctx.moveTo(xx, yy);
        ctx.lineTo(xx, yy + 7.5 * U);
        ctx.stroke();
      }
    }
    // Roof terrace
    ctx.fillStyle = "#5a5248";
    ctx.beginPath();
    ctx.moveTo(x - 40 * U, y - 30 * U);
    ctx.lineTo(x + 40 * U, y - 30 * U);
    ctx.lineTo(x + 35 * U, y - 52 * U);
    ctx.lineTo(x - 35 * U, y - 52 * U);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#c9963f";
    ctx.fillRect(x - 41 * U, y - 32 * U, 82 * U, 2.4 * U);
    // Smokestack
    ctx.fillStyle = "#2b2a28";
    ctx.fillRect(x + 22 * U, y - 84 * U, 8 * U, 40 * U);
    ctx.fillStyle = "#3a3936";
    ctx.fillRect(x + 21 * U, y - 87 * U, 10 * U, 4 * U);
    ctx.fillStyle = "#b8873a";
    [-74, -62, -50].forEach((o) => ctx.fillRect(x + 22 * U, y + o * U, 8 * U, 1.6 * U));
    // Brass dome
    const dg = ctx.createRadialGradient(x - 8 * U, y - 66 * U, 2 * U, x, y - 50 * U, 26 * U);
    dg.addColorStop(0, "#ffe7a3");
    dg.addColorStop(0.35, "#d6a24a");
    dg.addColorStop(0.8, "#8a5c1e");
    dg.addColorStop(1, "#4e3210");
    ctx.fillStyle = dg;
    ctx.beginPath();
    ctx.ellipse(x - 2 * U, y - 46 * U, 21 * U, 24 * U, 0, Math.PI, 0);
    ctx.ellipse(x - 2 * U, y - 46 * U, 21 * U, 6 * U, 0, 0, Math.PI);
    ctx.fill();
    ctx.strokeStyle = "rgba(78, 50, 16, 0.6)";
    ctx.lineWidth = 1 * U;
    [-12, 0, 12].forEach((o) => {
      ctx.beginPath();
      ctx.ellipse(x - 2 * U, y - 46 * U, Math.abs(o) * U + 0.1, 24 * U, 0, Math.PI, 0);
      ctx.stroke();
    });
    ctx.fillStyle = "#e9c46a";
    ctx.beginPath();
    ctx.arc(x - 2 * U, y - 71 * U, 2.6 * U, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = "#8a5c1e";
    ctx.lineWidth = 1.2 * U;
    ctx.beginPath();
    ctx.moveTo(x - 2 * U, y - 73 * U);
    ctx.lineTo(x - 2 * U, y - 80 * U);
    ctx.stroke();
    // Flag
    ctx.strokeStyle = "#1e1e1c";
    ctx.lineWidth = 1.2 * U;
    ctx.beginPath();
    ctx.moveTo(x - 32 * U, y - 50 * U);
    ctx.lineTo(x - 32 * U, y - 80 * U);
    ctx.stroke();
    ctx.fillStyle = "#7d211c";
    ctx.beginPath();
    ctx.moveTo(x - 32 * U, y - 80 * U);
    for (let i = 0; i <= 6; i++) ctx.lineTo(x - 32 * U + i * 2.6 * U, y - 80 * U + Math.sin(t * 4 + i * 0.9) * 1.2 * U);
    for (let i = 6; i >= 0; i--) ctx.lineTo(x - 32 * U + i * 2.6 * U, y - 71 * U + Math.sin(t * 4 + i * 0.9) * 1.2 * U);
    ctx.fill();
    ctx.strokeStyle = "#e9c46a";
    ctx.lineWidth = 0.9 * U;
    ctx.beginPath();
    ctx.arc(x - 24 * U, y - 75.5 * U, 2 * U, 0, TAU);
    ctx.stroke();
    // Windows and door
    const flick = 0.85 + Math.sin(t * 7 + b.id) * 0.05 + Math.sin(t * 13) * 0.04;
    [-30, -18, 10, 22].forEach((o) => {
      ctx.fillStyle = "#2a1d10";
      roundRect(ctx, x + o * U - 0.6 * U, y - 23 * U, 9.2 * U, 12.6 * U, 3.5 * U);
      ctx.fill();
      ctx.fillStyle = `rgba(255, 196, 92, ${flick})`;
      roundRect(ctx, x + o * U, y - 22.4 * U, 8 * U, 11.4 * U, 3 * U);
      ctx.fill();
      ctx.fillStyle = "rgba(60, 36, 12, 0.8)";
      ctx.fillRect(x + o * U + 3.6 * U, y - 22 * U, 0.8 * U, 11 * U);
      ctx.fillRect(x + o * U, y - 17.5 * U, 8 * U, 0.8 * U);
    });
    ctx.fillStyle = "#c9963f";
    roundRect(ctx, x - 7 * U, y - 20 * U, 14 * U, 20 * U, 6 * U);
    ctx.fill();
    ctx.fillStyle = "#3b2414";
    roundRect(ctx, x - 5.5 * U, y - 18.5 * U, 11 * U, 18.5 * U, 5 * U);
    ctx.fill();
    if (b.hp / b.max < 0.5) drawFire(ctx, x + 10 * U, y - 40 * U, U * 0.9, t);
    if (b.hitT > 0) {
      ctx.fillStyle = "rgba(255,80,60,0.18)";
      ctx.fillRect(x - 40 * U, y - 30 * U, 80 * U, 30 * U);
    }
  }

  function drawCottage(ctx, L, b, x, y, t) {
    const U = L.U * BUILDING_SCALE;
    if (b.dead) {
      drawRubble(ctx, x, y, 24 * U, U, t, false);
      return;
    }
    drawShadow(ctx, x + 6 * U, y + 2 * U, 30 * U, 8 * U, 0.36);
    const wg = ctx.createLinearGradient(0, y - 18 * U, 0, y);
    wg.addColorStop(0, "#dccaa0");
    wg.addColorStop(1, "#b9a57c");
    ctx.fillStyle = wg;
    ctx.fillRect(x - 22 * U, y - 18 * U, 44 * U, 18 * U);
    ctx.strokeStyle = "#4a3424";
    ctx.lineWidth = 1.6 * U;
    ctx.strokeRect(x - 22 * U, y - 18 * U, 44 * U, 18 * U);
    ctx.beginPath();
    ctx.moveTo(x - 11 * U, y - 18 * U);
    ctx.lineTo(x - 11 * U, y);
    ctx.moveTo(x + 11 * U, y - 18 * U);
    ctx.lineTo(x + 11 * U, y);
    ctx.moveTo(x - 22 * U, y - 18 * U);
    ctx.lineTo(x - 11 * U, y - 4 * U);
    ctx.stroke();
    // Roof
    const rg = ctx.createLinearGradient(0, y - 42 * U, 0, y - 17 * U);
    rg.addColorStop(0, "#5a271c");
    rg.addColorStop(1, "#7a3826");
    ctx.fillStyle = rg;
    ctx.beginPath();
    ctx.moveTo(x - 26 * U, y - 17 * U);
    ctx.lineTo(x + 26 * U, y - 17 * U);
    ctx.lineTo(x + 20 * U, y - 40 * U);
    ctx.lineTo(x - 20 * U, y - 40 * U);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "rgba(30, 10, 6, 0.45)";
    ctx.lineWidth = 0.9;
    for (let i = 1; i < 6; i++) {
      const yy = y - 17 * U - i * 3.9 * U;
      const inset = (i / 6) * 6 * U;
      ctx.beginPath();
      ctx.moveTo(x - 26 * U + inset, yy);
      ctx.lineTo(x + 26 * U - inset, yy);
      ctx.stroke();
    }
    ctx.fillStyle = "#9a4a32";
    ctx.fillRect(x - 20 * U, y - 41.5 * U, 40 * U, 2 * U);
    ctx.fillStyle = "#6e4636";
    ctx.fillRect(x + 8 * U, y - 48 * U, 6 * U, 12 * U);
    ctx.fillStyle = "#4a2e22";
    ctx.fillRect(x + 7.4 * U, y - 49 * U, 7.2 * U, 2 * U);
    // Windows and door
    const dim = b.hp / b.max < 0.5;
    const flick = 0.82 + Math.sin(t * 6 + b.id * 3) * 0.06;
    [-17.5, 9.5].forEach((o, i) => {
      ctx.fillStyle = "#2a1d10";
      ctx.fillRect(x + o * U - 0.6 * U, y - 14.6 * U, 9.2 * U, 8.2 * U);
      ctx.fillStyle = dim && i === 1 ? "#2b2622" : `rgba(255, 196, 92, ${flick})`;
      ctx.fillRect(x + o * U, y - 14 * U, 8 * U, 7 * U);
      ctx.fillStyle = "rgba(60, 36, 12, 0.85)";
      ctx.fillRect(x + o * U + 3.6 * U, y - 14 * U, 0.8 * U, 7 * U);
      ctx.fillRect(x + o * U, y - 10.9 * U, 8 * U, 0.8 * U);
    });
    ctx.fillStyle = "#4a2c18";
    ctx.fillRect(x - 3.5 * U, y - 12 * U, 7 * U, 12 * U);
    ctx.fillStyle = "#c9963f";
    ctx.fillRect(x + 1.5 * U, y - 6.5 * U, 1.2 * U, 1.2 * U);
    if (dim) {
      ctx.fillStyle = "rgba(20, 16, 12, 0.35)";
      ctx.fillRect(x - 22 * U, y - 18 * U, 44 * U, 18 * U);
      drawFire(ctx, x - 8 * U, y - 30 * U, U * 0.6, t);
    }
    if (b.hitT > 0) {
      ctx.fillStyle = "rgba(255,80,60,0.2)";
      ctx.fillRect(x - 22 * U, y - 18 * U, 44 * U, 18 * U);
    }
  }

  function drawRubble(ctx, x, y, r, U, t, big) {
    drawShadow(ctx, x + 4 * U, y + 1, r * 1.1, r * 0.32, 0.4);
    ctx.fillStyle = "#2a2420";
    ctx.beginPath();
    ctx.ellipse(x, y - 3 * U, r, r * 0.3, 0, 0, TAU);
    ctx.fill();
    for (let i = 0; i < (big ? 14 : 8); i++) {
      const hx = hash(i * 7.3 + r);
      const hy = hash(i * 3.1 + r);
      ctx.fillStyle = i % 3 ? "#3b2e24" : "#4d3a28";
      ctx.save();
      ctx.translate(x + (hx - 0.5) * r * 1.6, y - 3 * U + (hy - 0.5) * r * 0.4);
      ctx.rotate(hx * 3);
      ctx.fillRect(-4 * U, -1.2 * U, 8 * U, 2.4 * U);
      ctx.restore();
    }
    drawFire(ctx, x - r * 0.2, y - 4 * U, U * (big ? 1.2 : 0.8), t);
    drawFire(ctx, x + r * 0.3, y - 2 * U, U * (big ? 0.9 : 0.6), t + 1.7);
  }

  function drawFire(ctx, x, y, k, t) {
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    for (let i = 0; i < 4; i++) {
      const ph = t * 9 + i * 1.7;
      const h = (10 + Math.sin(ph) * 3 + i * 1.5) * k;
      const w = (4 - i * 0.5) * k;
      const ox = (i - 1.5) * 2.4 * k + Math.sin(ph * 0.7) * 1.2 * k;
      ctx.fillStyle = i < 2 ? "rgba(255, 120, 30, 0.55)" : "rgba(255, 210, 90, 0.6)";
      ctx.beginPath();
      ctx.moveTo(x + ox - w, y);
      ctx.quadraticCurveTo(x + ox - w * 0.6, y - h * 0.6, x + ox + Math.sin(ph) * 1.5 * k, y - h);
      ctx.quadraticCurveTo(x + ox + w * 0.6, y - h * 0.6, x + ox + w, y);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawTower(ctx, L, tw, x, y, t) {
    const U = L.U;
    const p = tw.build;
    ctx.save();
    if (p < 1) ctx.globalAlpha = 0.45 + p * 0.45;
    drawShadow(ctx, x + 5 * U, y + 1, 16 * U, 5 * U, 0.35);
    ctx.strokeStyle = "#4a3018";
    ctx.lineWidth = 2.4 * U;
    const top = y - 40 * U * Math.max(0.3, p);
    [-10, 10].forEach((o) => {
      ctx.beginPath();
      ctx.moveTo(x + o * U, y);
      ctx.lineTo(x + o * 0.75 * U, top);
      ctx.stroke();
    });
    ctx.lineWidth = 1.2 * U;
    ctx.beginPath();
    ctx.moveTo(x - 10 * U, y - 2 * U);
    ctx.lineTo(x + 7.5 * U, top + 4 * U);
    ctx.moveTo(x + 10 * U, y - 2 * U);
    ctx.lineTo(x - 7.5 * U, top + 4 * U);
    ctx.stroke();
    if (p >= 0.6) {
      ctx.fillStyle = "#7a5230";
      ctx.fillRect(x - 13 * U, top - 5 * U, 26 * U, 6 * U);
      ctx.fillStyle = "#5e3d1e";
      ctx.fillRect(x - 13 * U, top - 9 * U, 26 * U, 4 * U);
    }
    if (p >= 1) {
      // Gunner
      const a = screenAngle(L, tw.aim);
      ctx.fillStyle = "#34465c";
      ctx.fillRect(x - 3.5 * U, top - 15 * U, 7 * U, 7 * U);
      ctx.fillStyle = "#e0b48c";
      ctx.beginPath();
      ctx.arc(x, top - 17.5 * U, 2.8 * U, 0, TAU);
      ctx.fill();
      ctx.fillStyle = "#c9963f";
      ctx.beginPath();
      ctx.ellipse(x, top - 18.5 * U, 3.6 * U, 3 * U, 0, Math.PI, 0);
      ctx.fill();
      ctx.save();
      ctx.translate(x, top - 12 * U);
      ctx.rotate(a);
      ctx.strokeStyle = "#2a2a2a";
      ctx.lineWidth = 1.8 * U;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(16 * U - (tw.recoil || 0) * 2 * U, 0);
      ctx.stroke();
      ctx.restore();
      // Roof
      ctx.fillStyle = "#3b2a22";
      ctx.beginPath();
      ctx.moveTo(x - 16 * U, top - 22 * U);
      ctx.lineTo(x, top - 34 * U);
      ctx.lineTo(x + 16 * U, top - 22 * U);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = "#5e3d1e";
      ctx.lineWidth = 1.4 * U;
      ctx.beginPath();
      ctx.moveTo(x - 12 * U, top - 9 * U);
      ctx.lineTo(x - 12 * U, top - 22 * U);
      ctx.moveTo(x + 12 * U, top - 9 * U);
      ctx.lineTo(x + 12 * U, top - 22 * U);
      ctx.stroke();
    }
    ctx.restore();
  }

  // --- Frame ----------------------------------------------------------------

  return function render(ctx, game, view) {
    const L = game.layout;
    const { W, H, U } = L;
    const { dpr, t, dt } = view;
    const S = L.toScreen;
    const key = `${W}x${H}@${dpr}`;
    if (key !== groundKey) {
      const built = buildGround(L, dpr);
      ground = built.canvas;
      props = built;
      groundKey = key;
      ambient = [];
      fog = Array.from({ length: 16 }, (_, i) => ({
        f: 0.3 + hash(i * 3.3) * 0.85,
        l: L.lMin + hash(i * 7.7) * (L.lMax - L.lMin),
        size: (180 + hash(i * 1.9) * 240) * U,
        speed: (4 + hash(i * 5.1) * 8) * U * (i % 2 ? 1 : -1),
        a: 0.25 + hash(i * 2.2) * 0.35,
      }));
    }
    if (!fogTex) fogTex = makeFogTex();

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const sh = game.shake;
    ctx.translate(sh ? (Math.random() - 0.5) * sh : 0, sh ? (Math.random() - 0.5) * sh : 0);
    ctx.drawImage(ground, 0, 0, W, H);

    // Decals (splatter fades)
    for (const d of game.fx.decals) {
      const [x, y] = S(d.d, d.l);
      const a = Math.min(1, d.life / 2) * 0.75;
      ctx.fillStyle = d.human ? `rgba(90, 20, 16, ${a})` : `rgba(38, 50, 22, ${a})`;
      for (let i = 0; i < 6; i++) {
        const hx = hash(d.seed + i) - 0.5;
        const hy = hash(d.seed + i * 2.7) - 0.5;
        ctx.beginPath();
        ctx.ellipse(x + hx * d.r * 1.6, y + hy * d.r * 0.7, d.r * (0.35 + hash(d.seed + i * 5) * 0.4), d.r * 0.22, 0, 0, TAU);
        ctx.fill();
      }
    }

    // The wall's shadow on the mud, and sharpened stakes facing the horde
    const items = [];
    {
      const [sx0, sy0] = S(L.wallD + L.wallT / 2, L.segments[0].l0);
      const [sx1, sy1] = S(L.wallD + L.wallT / 2 + 20 * U, L.segments[L.segments.length - 1].l1);
      const sg = L.portrait ? ctx.createLinearGradient(0, sy0, 0, sy1) : ctx.createLinearGradient(sx0, 0, sx1, 0);
      sg.addColorStop(0, "rgba(0,0,0,0.45)");
      sg.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = sg;
      ctx.fillRect(Math.min(sx0, sx1), Math.min(sy0, sy1), Math.abs(sx1 - sx0), Math.abs(sy1 - sy0));
    }
    for (const seg of game.segments) {
      if (seg.broken || seg.gate) continue;
      const n = Math.max(1, Math.round((seg.l1 - seg.l0) / (22 * U)));
      for (let k = 0; k < n; k++) {
        const l = seg.l0 + ((k + 0.5) / n) * (seg.l1 - seg.l0);
        const [bx, by] = S(L.wallD + L.wallT / 2 + 2 * U, l);
        const [tx, ty] = S(L.wallD + L.wallT / 2 + 15 * U, l + (hash(seg.i * 17 + k) - 0.5) * 6 * U);
        items.push({
          y: by,
          draw: () => {
            ctx.strokeStyle = game.wallStone ? "#5c5952" : "#5a3a1c";
            ctx.lineWidth = 2.6 * U;
            ctx.lineCap = "round";
            ctx.beginPath();
            ctx.moveTo(bx, by - 4 * U);
            ctx.lineTo(tx, ty - 9 * U);
            ctx.stroke();
            ctx.strokeStyle = game.wallStone ? "#8d887d" : "#a8743d";
            ctx.lineWidth = 1 * U;
            ctx.beginPath();
            ctx.moveTo(bx, by - 5 * U);
            ctx.lineTo(tx, ty - 9.5 * U);
            ctx.stroke();
          },
        });
      }
    }
    const stone = game.wallStone;
    for (const seg of game.segments) {
      const sp = (L.portrait ? 8 : stone ? 10 : 6.5) * U;
      const n = Math.max(2, Math.round((seg.l1 - seg.l0) / sp));
      for (let k = 0; k < n; k++) {
        const l = seg.l0 + ((k + 0.5) / n) * (seg.l1 - seg.l0);
        const [, y] = S(L.wallD, l);
        items.push({ y, draw: () => drawWallPost(ctx, L, seg, l, k, t, stone) });
      }
      if (seg.gate) {
        [seg.l0 + 2 * U, seg.l1 - 2 * U].forEach((l) => {
          const [, y] = S(L.wallD, l);
          items.push({ y: y + 0.5, draw: () => drawGateTower(ctx, L, l, stone) });
        });
      }
    }
    for (const b of game.buildings) {
      const [x, y] = S(b.d, b.l);
      items.push({ y, draw: () => (b.type === "command" ? drawCommand : drawCottage)(ctx, L, b, x, y, t) });
    }
    for (const tw of game.towers) {
      const [x, y] = S(tw.d, tw.l);
      items.push({ y, draw: () => drawTower(ctx, L, tw, x, y, t) });
    }
    for (const s of game.soldiers) {
      const [x, y] = S(s.d, s.l);
      items.push({ y, draw: () => drawSoldier(ctx, L, s, x, y, t) });
    }
    for (const z of game.zombies) {
      const [x, y] = S(z.d, z.l);
      if (x < -40 || x > W + 40 || y < -40 || y > H + 60) continue;
      items.push({ y, draw: () => drawZombie(ctx, L, z, x, y, t) });
    }
    items.sort((a, b) => a.y - b.y);
    for (const it of items) it.draw();

    // Particles
    for (const p of game.fx.particles) {
      const [x, y] = S(p.d, p.l);
      const a = Math.min(1, p.life / 0.3);
      if (p.kind === "spark") {
        ctx.save();
        ctx.globalCompositeOperation = "lighter";
        ctx.strokeStyle = p.color;
        ctx.globalAlpha = a;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(x, y - p.h);
        const [vx, vy] = L.portrait ? [p.vl, -p.vd] : [p.vd, p.vl];
        ctx.lineTo(x - vx * 0.025, y - p.h - vy * 0.025 + p.vh * 0.02);
        ctx.stroke();
        ctx.restore();
        continue;
      }
      ctx.save();
      ctx.globalAlpha = p.kind === "casing" ? Math.min(1, p.life / 0.5) : a;
      ctx.translate(x, y - p.h);
      ctx.rotate(p.rot);
      ctx.fillStyle = p.kind === "casing" ? "#e3b552" : p.color;
      if (p.kind === "casing") ctx.fillRect(-1.4 * p.size, -0.6 * p.size, 2.8 * p.size, 1.2 * p.size);
      else ctx.fillRect(-p.size, -p.size * 0.5, p.size * 2, p.size);
      ctx.restore();
    }

    // Tracers and muzzle flashes
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    ctx.lineCap = "round";
    for (const tr of game.fx.tracers) {
      const [x0, y0] = S(tr.d0, tr.l0);
      const [x1, y1] = S(tr.d1, tr.l1);
      const a = tr.life / tr.max;
      const sx = x0;
      const sy = y0 - tr.h0;
      const ex = x1;
      const ey = y1 - tr.h1;
      const head = 1 - a * 0.6;
      const g = ctx.createLinearGradient(sx, sy, ex, ey);
      g.addColorStop(0, `rgba(255, 220, 140, 0)`);
      g.addColorStop(Math.max(0, head - 0.35), `rgba(255, 220, 140, ${0.15 * a})`);
      g.addColorStop(head, `rgba(255, 250, 220, ${0.95 * a})`);
      g.addColorStop(1, `rgba(255, 240, 200, ${0.5 * a})`);
      ctx.strokeStyle = g;
      ctx.lineWidth = (tr.sniper ? 4.2 : 3) * U;
      ctx.globalAlpha = 0.45;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(ex, ey);
      ctx.stroke();
      ctx.globalAlpha = 1;
      ctx.lineWidth = (tr.sniper ? 1.8 : 1.3) * U;
      ctx.stroke();
      // A hot streak a third of the way along, moving outward as it fades
      const hx = sx + (ex - sx) * head;
      const hy = sy + (ey - sy) * head;
      const tx = sx + (ex - sx) * Math.max(0, head - 0.22);
      const ty = sy + (ey - sy) * Math.max(0, head - 0.22);
      ctx.strokeStyle = `rgba(255, 255, 240, ${a})`;
      ctx.lineWidth = (tr.sniper ? 2.4 : 1.8) * U;
      ctx.beginPath();
      ctx.moveTo(tx, ty);
      ctx.lineTo(hx, hy);
      ctx.stroke();
    }
    for (const f of game.fx.flashes) {
      const [x, y] = S(f.d, f.l);
      const a = f.life / f.max;
      const ang = screenAngle(L, f.ang);
      const size = (f.big ? 13 : 9.5) * U * (0.75 + a * 0.5);
      const gx = x;
      const gy = y - f.h;
      const glow = ctx.createRadialGradient(gx, gy, 0, gx, gy, size * 3.2);
      glow.addColorStop(0, `rgba(255, 214, 130, ${0.8 * a})`);
      glow.addColorStop(1, "rgba(255, 150, 50, 0)");
      ctx.fillStyle = glow;
      ctx.fillRect(gx - size * 3.2, gy - size * 3.2, size * 6.4, size * 6.4);
      ctx.save();
      ctx.translate(gx, gy);
      ctx.rotate(ang);
      ctx.fillStyle = `rgba(255, 246, 200, ${a})`;
      ctx.beginPath();
      ctx.moveTo(0, -size * 0.35);
      ctx.lineTo(size * 1.6, 0);
      ctx.lineTo(0, size * 0.35);
      ctx.lineTo(size * 0.4, size * 0.9);
      ctx.lineTo(size * 0.5, 0);
      ctx.lineTo(size * 0.4, -size * 0.9);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();

    // Ambient smoke and steam
    emitT += dt;
    if (emitT > 0.12) {
      emitT = 0;
      for (const b of game.buildings) {
        const [x, y] = S(b.d, b.l);
        const B = BUILDING_SCALE;
        if (b.type === "command" && !b.dead) ambient.push({ x: x + 26 * U * B, y: y - 88 * U * B, vx: (2 + Math.random() * 3) * U, vy: -14 * U, r: 3 * U, gr: 7 * U, life: 3.2, max: 3.2, c: "235, 232, 222", a: 0.38 });
        else if (b.type === "cottage" && !b.dead && Math.random() < 0.35) ambient.push({ x: x + 11 * U * B, y: y - 50 * U * B, vx: 3 * U, vy: -9 * U, r: 2 * U, gr: 5 * U, life: 2.8, max: 2.8, c: "190, 186, 176", a: 0.3 });
        if (b.dead || b.hp / b.max < 0.5) ambient.push({ x: x + (Math.random() - 0.5) * 20 * U, y: y - (b.dead ? 10 : 34) * U, vx: 4 * U, vy: -16 * U, r: 4 * U, gr: 9 * U, life: 3.4, max: 3.4, c: "40, 36, 32", a: 0.45 });
      }
    }
    for (const p of ambient) {
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.r += p.gr * dt;
      const a = (p.life / p.max) * p.a;
      const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r);
      g.addColorStop(0, `rgba(${p.c}, ${a})`);
      g.addColorStop(1, `rgba(${p.c}, 0)`);
      ctx.fillStyle = g;
      ctx.fillRect(p.x - p.r, p.y - p.r, p.r * 2, p.r * 2);
    }
    ambient = ambient.filter((p) => p.life > 0).slice(-160);

    // Fog rolling over the wasteland, thickest at the far edge
    const span = L.dMax - L.wallD;
    for (const f of fog) {
      f.l += f.speed * dt;
      if (f.l < L.lMin - f.size) f.l = L.lMax + f.size;
      if (f.l > L.lMax + f.size) f.l = L.lMin - f.size;
      const d = L.wallD + span * f.f;
      const [x, y] = S(d, f.l);
      ctx.globalAlpha = f.a * Math.min(1, Math.max(0, (f.f - 0.25) * 1.6));
      ctx.drawImage(fogTex, x - f.size / 2, y - f.size / 2, f.size, f.size);
    }
    ctx.globalAlpha = 1;
    const [ex0, ey0] = S(L.dMax + 10, 0);
    const [ex1, ey1] = S(L.wallD + span * 0.45, 0);
    const eg = L.portrait ? ctx.createLinearGradient(0, ey0, 0, ey1) : ctx.createLinearGradient(ex0, 0, ex1, 0);
    eg.addColorStop(0, "rgba(150, 160, 146, 0.62)");
    eg.addColorStop(0.35, "rgba(120, 132, 118, 0.3)");
    eg.addColorStop(1, "rgba(120, 132, 118, 0)");
    ctx.fillStyle = eg;
    ctx.fillRect(0, 0, W, H);

    // Dusk, then the lights
    ctx.fillStyle = "rgba(14, 18, 28, 0.24)";
    ctx.fillRect(0, 0, W, H);
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    const glow = (x, y, r, rgb, a) => {
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, `rgba(${rgb}, ${a})`);
      g.addColorStop(1, `rgba(${rgb}, 0)`);
      ctx.fillStyle = g;
      ctx.fillRect(x - r, y - r, r * 2, r * 2);
    };
    for (const [x, y] of props.lamps) glow(x, y, 46 * U, "255, 190, 100", 0.22 + Math.sin(t * 5 + x) * 0.02);
    for (const b of game.buildings) {
      const [x, y] = S(b.d, b.l);
      if (b.dead) glow(x, y - 6 * U, 60 * U, "255, 110, 40", 0.22 + Math.sin(t * 11 + b.id) * 0.05);
      else if (b.type === "command") {
        glow(x, y - 14 * U, 70 * U, "255, 180, 90", 0.2);
        if (b.hp / b.max < 0.5) glow(x + 10 * U, y - 44 * U, 40 * U, "255, 120, 40", 0.2);
      } else {
        glow(x, y - 9 * U, 40 * U, "255, 185, 95", b.hp / b.max < 0.5 ? 0.08 : 0.17);
        if (b.hp / b.max < 0.5) glow(x - 8 * U, y - 34 * U, 30 * U, "255, 120, 40", 0.18);
      }
    }
    for (const f of game.fx.flashes) {
      const [x, y] = S(f.d, f.l);
      glow(x, y - f.h, (f.big ? 90 : 60) * U, "255, 200, 120", 0.42 * (f.life / f.max));
    }
    ctx.restore();

    // Vignette
    const vg = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.35, W / 2, H / 2, Math.max(W, H) * 0.75);
    vg.addColorStop(0, "rgba(0,0,0,0)");
    vg.addColorStop(1, "rgba(0,0,0,0.45)");
    ctx.fillStyle = vg;
    ctx.fillRect(0, 0, W, H);

    // --- Overlays: bars, orders, selection --------------------------------

    const bar = (x, y, w, ratio, color, h = 3) => {
      ctx.fillStyle = "rgba(10, 10, 8, 0.75)";
      ctx.fillRect(x - w / 2 - 1, y - 1, w + 2, h + 2);
      ctx.fillStyle = color;
      ctx.fillRect(x - w / 2, y, w * Math.max(0, ratio), h);
    };
    const hpColor = (r) => (r > 0.6 ? "#6ee36b" : r > 0.3 ? "#f2c14e" : "#ef5a43");

    for (const seg of game.segments) {
      const showBar = seg.broken || seg.hp < seg.max || seg.repair;
      if (!showBar) continue;
      const r = seg.hp / seg.max;
      const [x0, y0] = S(L.wallD - L.wallT / 2 - 7 * U, seg.l0 + 5 * U);
      const [x1, y1] = S(L.wallD - L.wallT / 2 - 7 * U, seg.l1 - 5 * U);
      const ox = L.portrait ? 0 : 0;
      const oy = L.portrait ? 8 * U : 0;
      ctx.lineCap = "butt";
      ctx.strokeStyle = "rgba(10, 10, 8, 0.75)";
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(x0 + ox, y0 + oy);
      ctx.lineTo(x1 + ox, y1 + oy);
      ctx.stroke();
      ctx.strokeStyle = seg.repair ? "#ffd56b" : hpColor(r);
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(x0 + ox, y0 + oy);
      ctx.lineTo(x0 + ox + (x1 - x0) * r, y0 + oy + (y1 - y0) * r);
      ctx.stroke();
      if (seg.broken && !seg.repair) {
        const [bx, by] = S(L.wallD, seg.lc);
        ctx.fillStyle = "rgba(239, 90, 67, 0.95)";
        ctx.font = `700 ${Math.round(10 * U)}px "IBM Plex Mono", ui-monospace, monospace`;
        ctx.textAlign = "center";
        ctx.fillText("BREACH", bx, by - 30 * U);
      }
    }
    for (const b of game.buildings) {
      if (b.dead) continue;
      const [x, y] = S(b.d, b.l);
      if (b.type === "command") bar(x, y - 98 * U * BUILDING_SCALE, 76 * U * BUILDING_SCALE, b.hp / b.max, hpColor(b.hp / b.max), 4);
      else if (b.hp < b.max) bar(x, y - 56 * U * BUILDING_SCALE, 40 * U * BUILDING_SCALE, b.hp / b.max, hpColor(b.hp / b.max));
    }
    for (const tw of game.towers) {
      const [x, y] = S(tw.d, tw.l);
      if (tw.build < 1) bar(x, y - 50 * U, 30 * U, tw.build, "#ffd56b");
      else if (tw.hp < tw.max) bar(x, y - 80 * U, 30 * U, tw.hp / tw.max, hpColor(tw.hp / tw.max));
    }
    for (const s of game.soldiers) {
      if (s.hp >= s.max && !s.selected) continue;
      const [x, y] = S(s.d, s.l);
      bar(x, y - 38 * U * UNIT_SCALE, 18 * U, s.hp / s.max, hpColor(s.hp / s.max), 2.5);
    }
    for (const z of game.zombies) {
      if (z.hp >= z.max) continue;
      const [x, y] = S(z.d, z.l);
      const k = z.type === "brute" ? 1.65 : 1;
      bar(x, y - 30 * U * k * UNIT_SCALE, (z.type === "brute" ? 26 : 14) * U, z.hp / z.max, "#d4483a", 2);
    }

    // Range rings for the selection
    const sel = game.soldiers.filter((s) => s.selected);
    if (sel.length && sel.length <= 3) {
      ctx.setLineDash([4, 5]);
      ctx.lineWidth = 1;
      for (const s of sel) {
        const [x, y] = S(s.d, s.l);
        ctx.strokeStyle = "rgba(93, 255, 122, 0.22)";
        ctx.beginPath();
        ctx.arc(x, y, UNITS[s.kind].range * U, 0, TAU);
        ctx.stroke();
      }
      ctx.setLineDash([]);
    }

    // Focus reticles
    const focused = new Set(sel.map((s) => s.focus).filter(Boolean));
    for (const o of game.fx.orders) if (o.kind === "focus" && o.target && !o.target.dead) focused.add(o.target);
    for (const z of focused) {
      if (z.dead) continue;
      const [x, y] = S(z.d, z.l);
      const k = z.type === "brute" ? 1.6 : 1;
      const r = 11 * U * k;
      const cy = y - 11 * U * k;
      ctx.save();
      ctx.translate(x, cy);
      ctx.rotate(t * 1.6);
      ctx.strokeStyle = "rgba(255, 70, 50, 0.95)";
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, TAU);
      ctx.stroke();
      for (let i = 0; i < 4; i++) {
        ctx.rotate(Math.PI / 2);
        ctx.beginPath();
        ctx.moveTo(r - 3 * U, 0);
        ctx.lineTo(r + 4 * U, 0);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Move and attack-move chevrons
    for (const o of game.fx.orders) {
      if (o.kind === "focus") continue;
      const [x, y] = S(o.d, o.l);
      const a = o.life / o.max;
      const color = o.kind === "attack" ? "255, 120, 70" : "93, 255, 122";
      ctx.strokeStyle = `rgba(${color}, ${a})`;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.ellipse(x, y, 14 * U * (0.5 + a * 0.7), 5.5 * U * (0.5 + a * 0.7), 0, 0, TAU);
      ctx.stroke();
      ctx.lineWidth = 2.6;
      ctx.lineJoin = "round";
      const drop = (1 - a) * 8 * U;
      for (let i = 0; i < 2; i++) {
        const cy = y - (16 - i * 6) * U + drop;
        ctx.beginPath();
        ctx.moveTo(x - 6 * U, cy - 5 * U);
        ctx.lineTo(x, cy);
        ctx.lineTo(x + 6 * U, cy - 5 * U);
        ctx.stroke();
      }
    }

    // Watchtower placement ghost
    if (game.mode === "tower" && game.ghost) {
      const gh = game.ghost;
      const [x, y] = S(gh.d, gh.l);
      ctx.save();
      ctx.globalAlpha = 0.6;
      drawTower(ctx, L, { build: 1, aim: 0, recoil: 0 }, x, y, t);
      ctx.restore();
      ctx.strokeStyle = gh.valid ? "rgba(93, 255, 122, 0.8)" : "rgba(255, 80, 60, 0.85)";
      ctx.fillStyle = gh.valid ? "rgba(93, 255, 122, 0.06)" : "rgba(255, 80, 60, 0.06)";
      ctx.setLineDash([5, 5]);
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(x, y, TOWER.range * U, 0, TAU);
      ctx.fill();
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.beginPath();
      ctx.ellipse(x, y, 16 * U, 6 * U, 0, 0, TAU);
      ctx.stroke();
      // Allowed band behind the wall
      const [a0x, a0y] = S(L.towerZone[0], L.lMin);
      const [a1x, a1y] = S(L.towerZone[1], L.lMax);
      ctx.fillStyle = "rgba(93, 255, 122, 0.05)";
      ctx.fillRect(Math.min(a0x, a1x), Math.min(a0y, a1y), Math.abs(a1x - a0x), Math.abs(a1y - a0y));
    }

    // Floating text
    ctx.textAlign = "center";
    ctx.font = `700 ${Math.round(11 * U)}px "IBM Plex Mono", ui-monospace, monospace`;
    for (const f of game.fx.floaters) {
      const [x, y] = S(f.d, f.l);
      ctx.globalAlpha = Math.min(1, f.life / 0.4);
      ctx.lineWidth = 3;
      ctx.strokeStyle = "rgba(0,0,0,0.7)";
      ctx.strokeText(f.text, x, y - f.h);
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, x, y - f.h);
    }
    ctx.globalAlpha = 1;

    // Selection box
    if (view.box) {
      const { x0, y0, x1, y1 } = view.box;
      const x = Math.min(x0, x1);
      const y = Math.min(y0, y1);
      const w = Math.abs(x1 - x0);
      const h = Math.abs(y1 - y0);
      ctx.fillStyle = "rgba(93, 255, 122, 0.1)";
      ctx.fillRect(x, y, w, h);
      ctx.strokeStyle = "rgba(93, 255, 122, 0.9)";
      ctx.lineWidth = 1;
      ctx.strokeRect(x + 0.5, y + 0.5, w, h);
      ctx.lineWidth = 2.5;
      const c = Math.min(8, w / 3, h / 3);
      [[x, y, 1, 1], [x + w, y, -1, 1], [x, y + h, 1, -1], [x + w, y + h, -1, -1]].forEach(([cx, cy, sx, sy]) => {
        ctx.beginPath();
        ctx.moveTo(cx + sx * c, cy);
        ctx.lineTo(cx, cy);
        ctx.lineTo(cx, cy + sy * c);
        ctx.stroke();
      });
    }

    // Hovered wall segment hint
    if (view.hoverSeg && !game.mode) {
      const seg = view.hoverSeg;
      const [x0, y0] = S(L.wallD, seg.l0);
      const [x1, y1] = S(L.wallD, seg.l1);
      ctx.strokeStyle = "rgba(255, 213, 107, 0.7)";
      ctx.setLineDash([3, 4]);
      ctx.lineWidth = 1.2;
      if (L.portrait) ctx.strokeRect(x0, y0 - 30 * U, x1 - x0, 34 * U + L.wallT / 2);
      else ctx.strokeRect(x0 - L.wallT / 2 - 4 * U, y0 - 30 * U, L.wallT + 8 * U, y1 - y0 + 30 * U);
      ctx.setLineDash([]);
    }
  };
}

