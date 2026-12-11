import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Game } from "./engine";
import { createRenderer } from "./render";
import { createAudio } from "./audio";
import { TOWER, UNITS, WALL } from "./config";
import "./game.css";

const FONTS = "https://fonts.googleapis.com/css2?family=Barlow+Condensed:wght@500;600;700&family=IBM+Plex+Mono:wght@400;500;600&display=swap";
const STEP = 1 / 60;

function useFonts() {
  useEffect(() => {
    if (document.querySelector(`link[href="${FONTS}"]`)) return;
    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = FONTS;
    document.head.appendChild(link);
  }, []);
}

// The colony defense game: a full-screen canvas battlefield with a brass HUD.
// Mounted (and its code loaded) only when the visitor asks to play.
export default function ColonyGame({ onExit }) {
  useFonts();
  const rootRef = useRef(null);
  const canvasRef = useRef(null);
  const gameRef = useRef(null);
  const audioRef = useRef(null);
  const boxRef = useRef(null);
  const dragRef = useRef(null);
  const hoverSegRef = useRef(null);
  const lastClick = useRef({ t: 0, id: null });
  const attackArm = useRef(false);
  const [hud, setHud] = useState(null);
  const [banner, setBanner] = useState(null);
  const [toasts, setToasts] = useState([]);
  const [announce, setAnnounce] = useState("");
  const [touch, setTouch] = useState(() => window.matchMedia("(pointer: coarse)").matches);
  const [armed, setArmed] = useState(false);
  const [hint, setHint] = useState(true);

  const toast = useCallback((text, tone = "info") => {
    const id = Math.random();
    setToasts((list) => [...list.slice(-2), { id, text, tone }]);
    setTimeout(() => setToasts((list) => list.filter((t) => t.id !== id)), 2600);
  }, []);

  const onEvent = useCallback(
    (e) => {
      if (e.type === "wave") {
        setBanner({ id: Math.random(), title: e.final ? "The final horde!" : "A horde is approaching!", sub: `Wave ${e.wave} · ${e.count} infected`, final: e.final });
        setAnnounce(`Wave ${e.wave}: a horde of ${e.count} is approaching.`);
        setHint(false);
      } else if (e.type === "cleared") {
        toast(`Wave ${e.wave} repelled`, "good");
        setAnnounce(`Wave ${e.wave} repelled.`);
      } else if (e.type === "breach") {
        toast("The wall is breached!", "bad");
        setAnnounce("The wall is breached.");
      } else if (e.type === "destroyed") {
        toast(e.building === "cottage" ? "A cottage has fallen" : e.building === "tower" ? "A watchtower has fallen" : "The Command Center has fallen", "bad");
      } else if (e.type === "lost") {
        toast(`${e.kind === "sniper" ? "Sniper" : "Soldier"} lost`, "bad");
      } else if (e.type === "deny") {
        toast(e.message, "warn");
      } else if (e.type === "victory") {
        setAnnounce(`Victory. The colony survived all waves with ${e.kills} kills.`);
      } else if (e.type === "defeat") {
        setAnnounce(`Defeat. The colony fell on wave ${e.wave}.`);
      }
    },
    [toast]
  );

  useEffect(() => {
    if (!banner) return;
    const id = setTimeout(() => setBanner(null), 3400);
    return () => clearTimeout(id);
  }, [banner]);

  useEffect(() => {
    const id = setTimeout(() => setHint(false), 14000);
    return () => clearTimeout(id);
  }, []);

  // Game, renderer, loop
  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");
    const audio = createAudio();
    audio.unlock();
    audioRef.current = audio;
    const game = new Game(window.innerWidth, window.innerHeight, { audio, onEvent });
    gameRef.current = game;
    let frozen = false;
    if (location.search.includes("colony-debug")) {
      window.__colony = game;
      window.__colonyFreeze = (on) => (frozen = on);
    }
    const render = createRenderer();
    let dpr = Math.min(2, window.devicePixelRatio || 1);

    const size = () => {
      dpr = Math.min(2, window.devicePixelRatio || 1);
      const w = window.innerWidth;
      const h = window.innerHeight;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      game.resize(w, h);
    };
    size();
    window.addEventListener("resize", size);

    let raf = 0;
    let last = performance.now();
    let acc = 0;
    let lastHud = 0;
    const frame = (now) => {
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      acc += dt;
      let n = 0;
      while (acc >= STEP && n < 6) {
        if (!frozen) game.update(STEP);
        acc -= STEP;
        n++;
      }
      if (n === 6) acc = 0;
      render(ctx, game, { dpr, t: now / 1000, dt: game.paused ? 0 : dt, box: boxRef.current, hoverSeg: hoverSegRef.current });
      if (now - lastHud > 100) {
        lastHud = now;
        setHud(game.snapshot());
      }
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);

    const onVisibility = () => {
      if (document.hidden && !game.ended) game.paused = true;
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", size);
      document.removeEventListener("visibilitychange", onVisibility);
      if (window.__colony === game) delete window.__colony;
    };
  }, [onEvent]);

  // Lock the page underneath and take focus; give it back on exit
  useEffect(() => {
    const prev = document.activeElement;
    const html = document.documentElement;
    const overflow = html.style.overflow;
    html.style.overflow = "hidden";
    rootRef.current?.focus();
    return () => {
      html.style.overflow = overflow;
      prev?.focus?.();
    };
  }, []);

  const act = useCallback(
    (fn) => {
      const game = gameRef.current;
      if (!game) return;
      audioRef.current?.unlock();
      fn(game);
      setHud(game.snapshot());
    },
    []
  );

  const setArm = (v) => {
    attackArm.current = v;
    setArmed(v);
  };

  // Keyboard
  useEffect(() => {
    const onKey = (e) => {
      const game = gameRef.current;
      if (!game || e.altKey) return;
      const k = e.key.toLowerCase();
      if ((e.metaKey || e.ctrlKey) && k === "a") {
        e.preventDefault();
        game.selectAll();
        return;
      }
      if (e.metaKey || e.ctrlKey) return;
      if (e.target instanceof HTMLButtonElement && (k === " " || k === "enter")) return;
      const map = {
        1: () => game.train("soldier"),
        2: () => game.train("sniper"),
        3: () => game.repairWorst(),
        4: () => game.beginTower(),
        5: () => game.upgradeWall(),
        a: () => game.selected().length && setArm(true),
        s: () => game.stop(),
        h: () => game.stop(),
        n: () => game.sendWaveNow(),
        p: () => (game.paused = !game.paused),
        " ": () => (game.paused = !game.paused),
        m: () => audioRef.current?.setMuted(!audioRef.current.muted),
      };
      if (k === "escape") {
        e.preventDefault();
        if (attackArm.current) setArm(false);
        else if (game.cancelMode()) {
          /* placement cancelled */
        } else if (game.selected().length) game.deselect();
        else onExit();
        return;
      }
      const fn = map[k];
      if (!fn || game.ended) return;
      e.preventDefault();
      audioRef.current?.unlock();
      fn();
      setHud(game.snapshot());
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onExit]);

  // Pointer input on the battlefield
  const pos = (e) => {
    const r = canvasRef.current.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };

  function updateCursor(x, y) {
    const game = gameRef.current;
    const canvas = canvasRef.current;
    hoverSegRef.current = null;
    if (game.mode === "tower") {
      game.setGhost(x, y);
      canvas.style.cursor = game.ghost?.valid ? "copy" : "not-allowed";
      return;
    }
    if (attackArm.current) {
      canvas.style.cursor = "crosshair";
      return;
    }
    if (game.soldierAt(x, y)) {
      canvas.style.cursor = "pointer";
      return;
    }
    const hasSel = game.selected().length > 0;
    if (hasSel && game.zombieAt(x, y)) {
      canvas.style.cursor = "crosshair";
      return;
    }
    const seg = game.segmentAtPoint(x, y);
    if (seg && (seg.broken || seg.hp < seg.max) && !hasSel) {
      hoverSegRef.current = seg;
      canvas.style.cursor = "pointer";
      return;
    }
    canvas.style.cursor = "default";
  }

  function onPointerDown(e) {
    const game = gameRef.current;
    if (!game || game.ended) return;
    audioRef.current?.unlock();
    setTouch(e.pointerType === "touch");
    const { x, y } = pos(e);
    if (e.button === 2) {
      e.preventDefault();
      if (game.cancelMode()) return;
      if (attackArm.current) {
        setArm(false);
        return;
      }
      game.commandAt(x, y, false);
      return;
    }
    if (e.button !== 0) return;
    if (game.mode === "tower") {
      game.placeTower(x, y);
      setHud(game.snapshot());
      return;
    }
    if (attackArm.current) {
      game.commandAt(x, y, true);
      setArm(false);
      return;
    }
    canvasRef.current.setPointerCapture(e.pointerId);
    dragRef.current = { id: e.pointerId, x0: x, y0: y, x1: x, y1: y, moved: false, touch: e.pointerType === "touch", shift: e.shiftKey };
  }

  function onPointerMove(e) {
    const game = gameRef.current;
    if (!game) return;
    const { x, y } = pos(e);
    const d = dragRef.current;
    if (d && e.pointerId === d.id) {
      d.x1 = x;
      d.y1 = y;
      if (!d.moved && Math.hypot(x - d.x0, y - d.y0) > (d.touch ? 12 : 6)) d.moved = true;
      if (d.moved) boxRef.current = { x0: d.x0, y0: d.y0, x1: x, y1: y };
      return;
    }
    if (e.pointerType !== "touch") updateCursor(x, y);
  }

  function onPointerUp(e) {
    const game = gameRef.current;
    const d = dragRef.current;
    if (!game || !d || e.pointerId !== d.id) return;
    dragRef.current = null;
    boxRef.current = null;
    const { x, y } = pos(e);
    if (d.moved) {
      const any = game.selectBox(d.x0, d.y0, x, y, d.shift);
      if (!any && !d.shift) game.deselect();
      setHint(false);
      setHud(game.snapshot());
      return;
    }
    if (d.touch) {
      const s = game.soldierAt(x, y);
      if (s) game.selectAt(x, y, false, false);
      else if (game.selected().length) game.commandAt(x, y, false);
      else game.selectAt(x, y, false, false);
    } else {
      const s = game.soldierAt(x, y);
      const now = performance.now();
      const double = s && now - lastClick.current.t < 320 && lastClick.current.id === s.id;
      lastClick.current = { t: now, id: s?.id ?? null };
      game.selectAt(x, y, d.shift, double);
    }
    setHud(game.snapshot());
  }

  function onPointerCancel() {
    dragRef.current = null;
    boxRef.current = null;
  }

  const g = gameRef.current;
  const h = hud;

  return createPortal(
    <div ref={rootRef} className="cg-root" role="dialog" aria-modal="true" aria-label="Colony defense: hold the wall against the infected" tabIndex={-1}>
      <canvas
        ref={canvasRef}
        className="cg-canvas"
        aria-label="Battlefield. Select soldiers and order them to defend the wall."
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerCancel}
        onContextMenu={(e) => e.preventDefault()}
      />

      {h && (
        <header className="cg-hud">
          <div className="cg-brand" aria-hidden="true">
            <GearIcon />
            <span>DeMaria Colony</span>
          </div>
          <Res icon={<GoldIcon />} label="Gold" value={h.gold} />
          <Res icon={<WoodIcon />} label="Wood" value={h.wood} />
          <div className="cg-wave">
            <span className="cg-wave-num">
              Wave {h.phase === "countdown" ? h.wave + 1 : h.wave}
              <small> / {h.endless ? "∞" : h.total}</small>
            </span>
            {h.phase === "countdown" ? (
              <>
                <span className="cg-wave-timer" aria-label={`Next horde in ${h.countdown} seconds`}>
                  <ClockIcon />
                  {formatTime(h.countdown)}
                </span>
                <button type="button" className="cg-btn cg-btn-send" onClick={() => act((gm) => gm.sendWaveNow())} title="Send the next wave now for bonus gold (N)" aria-label="Send wave now">
                  Send<span className="cg-send-long"> wave</span> now
                </button>
              </>
            ) : (
              <span className="cg-wave-live">
                <i /> {h.zombies} infected
              </span>
            )}
          </div>
          <Res icon={<SkullIcon />} label="Kills" value={h.kills} />
          <div className="cg-hud-spacer" />
          <div className="cg-hud-actions">
            <IconButton className="cg-opt" label={audioRef.current?.muted ? "Unmute sound (M)" : "Mute sound (M)"} onClick={() => act(() => audioRef.current.setMuted(!audioRef.current.muted))}>
              {audioRef.current?.muted ? <MutedIcon /> : <SoundIcon />}
            </IconButton>
            <IconButton label={h.paused ? "Resume (P)" : "Pause (P)"} onClick={() => act((gm) => (gm.paused = !gm.paused))}>
              {h.paused ? <PlayIcon /> : <PauseIcon />}
            </IconButton>
            <IconButton className="cg-opt" label="Restart" onClick={() => act((gm) => gm.reset())}>
              <RestartIcon />
            </IconButton>
            <button type="button" className="cg-btn cg-btn-exit" onClick={onExit} title="Back to the portfolio (Esc)" aria-label="Exit to the portfolio">
              <ExitIcon />
              <span>Exit</span>
            </button>
          </div>
        </header>
      )}

      {h && (
        <section className="cg-panel" aria-label="Command Center">
          <div className="cg-panel-head">
            <span className="cg-panel-title">Command Center</span>
            <span className="cg-meter" aria-label={`Command Center health ${Math.round(h.command * 100)} percent`}>
              <span style={{ width: `${h.command * 100}%`, background: h.command > 0.6 ? "#6ee36b" : h.command > 0.3 ? "#f2c14e" : "#ef5a43" }} />
            </span>
            <span className="cg-panel-meta">
              {h.soldiers} troops · {h.cottages}/4 homes
            </span>
          </div>
          <div className="cg-cmds">
            <Cmd hotkey="1" label="Soldier" cost={UNITS.soldier.cost} disabled={!h.afford.soldier} onClick={() => act((gm) => gm.train("soldier"))} title="Train a rifleman (1)">
              <SoldierIcon />
            </Cmd>
            <Cmd hotkey="2" label="Sniper" cost={UNITS.sniper.cost} disabled={!h.afford.sniper} onClick={() => act((gm) => gm.train("sniper"))} title="Train a long-range sniper (2)">
              <SniperIcon />
            </Cmd>
            <Cmd hotkey="3" label={h.breaches ? "Rebuild" : "Repair"} cost={{ gold: 0, wood: WALL.rebuildWood }} costLabel="wood" disabled={!h.damagedWall} alert={h.breaches > 0} onClick={() => act((gm) => gm.repairWorst())} title="Repair the most damaged wall segment, or click a segment (3)">
              <HammerIcon />
            </Cmd>
            <Cmd hotkey="4" label="Tower" cost={TOWER.cost} disabled={!h.afford.tower} active={h.mode === "tower"} onClick={() => act((gm) => gm.beginTower())} title="Build a watchtower behind the wall (4)">
              <TowerIcon />
            </Cmd>
            <Cmd hotkey="5" label={h.wallStone ? "Stone ✓" : "Stone wall"} cost={WALL.upgradeCost} disabled={h.wallStone || !h.afford.upgrade} done={h.wallStone} onClick={() => act((gm) => gm.upgradeWall())} title="Upgrade the wall to stone: double HP (5)">
              <StoneIcon />
            </Cmd>
          </div>
          <div className="cg-panel-foot">
            {h.queue.length > 0 && (
              <span className="cg-queue" aria-label={`Training ${h.queue.length}`}>
                {h.queue.map((q, i) => (
                  <span key={i} className="cg-queue-item" title={q.kind}>
                    {q.kind === "sniper" ? <SniperIcon /> : <SoldierIcon />}
                    {i === 0 && <span className="cg-queue-bar" style={{ width: `${q.p * 100}%` }} />}
                  </span>
                ))}
              </span>
            )}
            <span className="cg-selection">
              {h.mode === "tower"
                ? "Click just behind the wall to place the watchtower · Esc to cancel"
                : armed
                  ? "Attack-move: click a destination"
                  : h.selected
                    ? `${h.selected} selected${h.selectedSnipers ? ` · ${h.selectedSnipers} sniper${h.selectedSnipers > 1 ? "s" : ""}` : ""}${h.selectedVets ? ` · ${h.selectedVets}★` : ""} · ${touch ? "tap ground to move" : "right-click to move, A attack-move, S hold"}`
                    : touch
                      ? "Tap a soldier or drag to box-select"
                      : "Drag to select · double-click a soldier for all"}
            </span>
          </div>
        </section>
      )}

      {hint && h && !h.ended && (
        <div className="cg-hint" role="note">
          {touch ? (
            <>
              <b>Hold the wall.</b> Tap a soldier (or drag a box), then tap the ground to move. Tap a zombie to focus fire.
            </>
          ) : (
            <>
              <b>Hold the wall.</b> Drag to select soldiers · Right-click to move · Right-click a zombie to focus fire · Click a damaged wall to repair
            </>
          )}
        </div>
      )}

      {banner && (
        <div key={banner.id} className={`cg-banner${banner.final ? " is-final" : ""}`} aria-hidden="true">
          <span className="cg-banner-rule" />
          <strong>{banner.title}</strong>
          <span>{banner.sub}</span>
          <span className="cg-banner-rule" />
        </div>
      )}

      <div className="cg-toasts" aria-hidden="true">
        {toasts.map((t) => (
          <div key={t.id} className={`cg-toast is-${t.tone}`}>
            {t.text}
          </div>
        ))}
      </div>

      {h?.paused && !h.ended && (
        <div className="cg-paused">
          <div className="cg-card">
            <h2>Paused</h2>
            <div className="cg-card-actions">
              <button type="button" className="cg-btn cg-btn-primary" onClick={() => act((gm) => (gm.paused = false))} autoFocus>
                Resume
              </button>
              <button type="button" className="cg-btn" onClick={() => act(() => audioRef.current.setMuted(!audioRef.current.muted))}>
                {audioRef.current?.muted ? "Sound on" : "Sound off"}
              </button>
              <button type="button" className="cg-btn" onClick={() => act((gm) => gm.reset())}>
                Restart
              </button>
              <button type="button" className="cg-btn" onClick={onExit}>
                Exit to portfolio
              </button>
            </div>
          </div>
        </div>
      )}

      {h?.ended && g && (
        <div className="cg-paused is-end">
          <div className={`cg-card is-${h.ended}`}>
            <span className="cg-card-kicker">{h.ended === "victory" ? "Victory" : "Defeat"}</span>
            <h2>{h.ended === "victory" ? "The colony stands!" : "The colony has fallen"}</h2>
            <dl className="cg-stats">
              <div>
                <dt>Waves survived</dt>
                <dd>{h.ended === "victory" ? h.wave : Math.max(0, h.wave - 1)}</dd>
              </div>
              <div>
                <dt>Infected killed</dt>
                <dd>{h.kills}</dd>
              </div>
              <div>
                <dt>Homes standing</dt>
                <dd>{h.cottages} / 4</dd>
              </div>
            </dl>
            <div className="cg-card-actions">
              {h.ended === "victory" && (
                <button type="button" className="cg-btn cg-btn-primary" onClick={() => act((gm) => gm.continueEndless())} autoFocus>
                  Endless mode
                </button>
              )}
              <button type="button" className={`cg-btn${h.ended === "defeat" ? " cg-btn-primary" : ""}`} onClick={() => act((gm) => gm.reset())} autoFocus={h.ended === "defeat"}>
                Play again
              </button>
              <button type="button" className="cg-btn" onClick={onExit}>
                Exit to portfolio
              </button>
            </div>
          </div>
        </div>
      )}

      <p className="cg-sr" aria-live="polite">
        {announce}
      </p>
    </div>,
    document.body
  );
}

function formatTime(s) {
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

function Res({ icon, label, value }) {
  return (
    <span className="cg-res" title={label}>
      {icon}
      <span className="cg-res-label">{label}</span>
      <b>{value.toLocaleString("en-US")}</b>
    </span>
  );
}

function IconButton({ label, onClick, className = "", children }) {
  return (
    <button type="button" className={`cg-btn cg-btn-icon ${className}`} onClick={onClick} aria-label={label} title={label}>
      {children}
    </button>
  );
}

function Cmd({ hotkey, label, cost, costLabel, disabled, active, done, alert, onClick, title, children }) {
  return (
    <button type="button" className={`cg-cmd${active ? " is-active" : ""}${done ? " is-done" : ""}${alert ? " is-alert" : ""}`} disabled={disabled} onClick={onClick} title={title} aria-label={title}>
      <kbd>{hotkey}</kbd>
      <span className="cg-cmd-icon">{children}</span>
      <span className="cg-cmd-label">{label}</span>
      {!done && (
        <span className="cg-cmd-cost">
          {cost.gold > 0 && (
            <span>
              <GoldIcon />
              {cost.gold}
            </span>
          )}
          {cost.wood > 0 && (
            <span>
              <WoodIcon />
              {costLabel === "wood" ? `≤${cost.wood}` : cost.wood}
            </span>
          )}
        </span>
      )}
    </button>
  );
}

// --- Icons (16px, currentColor unless noted) ---------------------------------

const ic = { width: 16, height: 16, viewBox: "0 0 16 16", "aria-hidden": true };

function GoldIcon() {
  return (
    <svg {...ic}>
      <circle cx="8" cy="8" r="6" fill="#e0a43a" stroke="#8a5f1c" />
      <circle cx="8" cy="8" r="3.6" fill="none" stroke="#8a5f1c" strokeWidth="0.9" />
      <path d="M6.3 5.6 8 4.6l1.7 1" stroke="#ffe39a" strokeWidth="0.8" fill="none" />
    </svg>
  );
}
function WoodIcon() {
  return (
    <svg {...ic}>
      <rect x="1.5" y="5" width="11" height="6" rx="1.5" fill="#8a5a2b" />
      <ellipse cx="12.5" cy="8" rx="2" ry="3" fill="#c79356" stroke="#6b4220" />
      <ellipse cx="12.5" cy="8" rx="0.8" ry="1.3" fill="#6b4220" />
      <path d="M3 7h6M4 9.5h5" stroke="#6b4220" strokeWidth="0.7" />
    </svg>
  );
}
function SkullIcon() {
  return (
    <svg {...ic} fill="#a9c08a">
      <path d="M8 1.8c-3.3 0-5.4 2.3-5.4 5.1 0 1.8.9 3 2 3.7v2.4h1.6v-1.3h1v1.3h1.6v-1.3h1v1.3h1.6V10.6c1.1-.7 2-1.9 2-3.7 0-2.8-2.1-5.1-5.4-5.1Z" />
      <circle cx="5.9" cy="7.3" r="1.3" fill="#1d1f17" />
      <circle cx="10.1" cy="7.3" r="1.3" fill="#1d1f17" />
    </svg>
  );
}
function ClockIcon() {
  return (
    <svg {...ic} fill="none" stroke="currentColor" strokeWidth="1.4">
      <circle cx="8" cy="8.5" r="5.5" />
      <path d="M8 5.5v3.2l2 1.3M6.5 1.8h3" strokeLinecap="round" />
    </svg>
  );
}
function GearIcon() {
  return (
    <svg {...ic} viewBox="0 0 24 24" fill="#c9963f">
      <path d="M10.3 2h3.4l.5 2.6 1.9.8 2.2-1.5 2.4 2.4-1.5 2.2.8 1.9 2.6.5v3.4l-2.6.5-.8 1.9 1.5 2.2-2.4 2.4-2.2-1.5-1.9.8-.5 2.6h-3.4l-.5-2.6-1.9-.8-2.2 1.5-2.4-2.4 1.5-2.2-.8-1.9L2 13.7v-3.4l2.6-.5.8-1.9-1.5-2.2 2.4-2.4 2.2 1.5 1.9-.8Z" />
      <circle cx="12" cy="12" r="3.6" fill="#1c1d19" />
    </svg>
  );
}
function SoundIcon() {
  return (
    <svg {...ic} fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
      <path d="M2.5 6h2.5L8.5 3v10L5 10H2.5Z" fill="currentColor" />
      <path d="M11 5.5a3.5 3.5 0 0 1 0 5M12.8 3.6a6 6 0 0 1 0 8.8" />
    </svg>
  );
}
function MutedIcon() {
  return (
    <svg {...ic} fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
      <path d="M2.5 6h2.5L8.5 3v10L5 10H2.5Z" fill="currentColor" />
      <path d="m11 6 3.5 4M14.5 6 11 10" />
    </svg>
  );
}
function PauseIcon() {
  return (
    <svg {...ic} fill="currentColor">
      <rect x="4" y="3" width="3" height="10" rx="0.8" />
      <rect x="9" y="3" width="3" height="10" rx="0.8" />
    </svg>
  );
}
function PlayIcon() {
  return (
    <svg {...ic} fill="currentColor">
      <path d="M4.5 2.8v10.4L13 8Z" />
    </svg>
  );
}
function RestartIcon() {
  return (
    <svg {...ic} fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M3 8a5 5 0 1 0 1.6-3.7" />
      <path d="M3 2.5v3h3" />
    </svg>
  );
}
function ExitIcon() {
  return (
    <svg {...ic} fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M6.5 3H3v10h3.5M10 5l3 3-3 3M13 8H6" />
    </svg>
  );
}
function SoldierIcon() {
  return (
    <svg {...ic} viewBox="0 0 24 24">
      <path d="M8 22v-6M16 22v-6" stroke="#22241f" strokeWidth="2.4" strokeLinecap="round" />
      <path d="M6.5 9h11l1.3 9H5.2Z" fill="#46617f" />
      <circle cx="12" cy="6.2" r="3" fill="#e0b48c" />
      <path d="M8.2 6.3a3.8 3.8 0 0 1 7.6 0Z" fill="#d9a441" />
      <path d="M6.8 6.4h10.4" stroke="#8a5c1e" strokeWidth="1.2" />
      <path d="M10 13 22 9.5" stroke="#2a2a2a" strokeWidth="1.8" strokeLinecap="round" />
      <path d="M9 12.4h5" stroke="#6b4526" strokeWidth="2.4" strokeLinecap="round" />
    </svg>
  );
}
function SniperIcon() {
  return (
    <svg {...ic} viewBox="0 0 24 24">
      <path d="M8 22v-6M16 22v-6" stroke="#22241f" strokeWidth="2.4" strokeLinecap="round" />
      <path d="M6.5 9h11l1.6 10H4.9Z" fill="#5b5a37" />
      <circle cx="12" cy="6.4" r="3" fill="#e0b48c" />
      <path d="M5.5 5.2h13" stroke="#2c2a22" strokeWidth="1.8" strokeLinecap="round" />
      <rect x="8.8" y="1.6" width="6.4" height="3.6" rx="0.6" fill="#2c2a22" />
      <path d="M9 13.2 23.5 10" stroke="#2a2a2a" strokeWidth="1.6" strokeLinecap="round" />
      <path d="M13 10.6h5" stroke="#c9963f" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}
function HammerIcon() {
  return (
    <svg {...ic} viewBox="0 0 24 24">
      <path d="M13.4 9.6 4 19a1.8 1.8 0 0 0 2.6 2.6l9.4-9.4" fill="#8a5a2b" stroke="#4a3018" strokeWidth="1" />
      <path d="m11.2 6.2 4.6-3.6 5.6 5.6-3.6 4.6-2.2-2.2-2.2.8-1-1 .8-2.2Z" fill="#9aa0a6" stroke="#3a3d40" strokeWidth="1" strokeLinejoin="round" />
    </svg>
  );
}
function TowerIcon() {
  return (
    <svg {...ic} viewBox="0 0 24 24">
      <path d="M7 22 8.6 10M17 22l-1.6-12M7.6 18l8.2-6M16.4 18 8.2 12" stroke="#6b4526" strokeWidth="1.6" strokeLinecap="round" />
      <rect x="5.5" y="8" width="13" height="3" fill="#8a5a2b" />
      <path d="M4.5 8 12 2.5 19.5 8Z" fill="#5a2f22" />
      <circle cx="12" cy="6.5" r="1.4" fill="#ffd27a" />
    </svg>
  );
}
function StoneIcon() {
  return (
    <svg {...ic} viewBox="0 0 24 24">
      <path d="M3 9h3V6h3v3h2V6h3v3h2V6h3v3h2v13H3Z" fill="#9a958a" stroke="#4d4a44" strokeWidth="1" strokeLinejoin="round" />
      <path d="M3 13.5h18M3 18h18M8 13.5V18M14 13.5V18M11 18v4M17 18v4M5 9v4.5M17 9v4.5M11 9v4.5" stroke="#4d4a44" strokeWidth="0.9" />
    </svg>
  );
}
