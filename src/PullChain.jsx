import { useEffect, useRef } from "react";
import { useReducedMotion } from "motion/react";
import useTheme, { isDarkTheme } from "./useTheme";
import { primeSwitchSound, playSwitchClick, playSwitchRelease } from "./switchClick";

const SEGMENTS = 20;
const DOT_SPACING = 5;
const MAX_DOTS = 64;
const STEP = 1 / 120;
const MAX_STEPS_PER_FRAME = 6;

// Bright bead while the lights are on, dimmer once they're off
const BEAD_ON = "radial-gradient(circle at 35% 30%, #FFD2A8 0%, #FB923C 45%, #EA6A1A 100%)";
const BEAD_OFF = "radial-gradient(circle at 35% 30%, #C9A68A 0%, #9A6A4A 50%, #6B4630 100%)";

// The switch detent. The catch sits CATCH_TRAVEL x threshold of pull past the
// rope's length. The first FREE_FRACTION of that is nearly free (the bead
// follows at FREE_SLOPE px per px pulled); then resistance ramps up until the
// bead moves CATCH_SLOPE px per px at the catch. There the switch gives: the
// bead snaps SNAP px on and the theme flips.
const CATCH_TRAVEL = 2.6;
const FREE_FRACTION = 0.55;
const FREE_SLOPE = 0.9;
const CATCH_SLOPE = 0.3;
const SNAP = 12;
const KEY_PULL_MS = 120;
const KEY_HOLD_MS = 70;

// Chain fed out of the anchor for a pull of `over` px, up to the catch
function preCatch(over, catchAt) {
  const free = catchAt * FREE_FRACTION;
  const o = Math.min(Math.max(over, 0), catchAt);
  if (o <= free) return o * FREE_SLOPE;
  const ramp = catchAt - free;
  const r = (o - free) / ramp;
  return free * FREE_SLOPE + ramp * (FREE_SLOPE * r - ((FREE_SLOPE - CATCH_SLOPE) * r * r) / 2);
}

const chainLength = () => (window.innerWidth < 768 ? 84 : 104);

// A Verlet rope: SEGMENTS + 1 point masses under gravity and air drag, held
// together by max-distance constraints and pinned at the top edge. Pulling the
// bead past the rope's length feeds extra chain out of the anchor (like a real
// pull switch); that slack is reeled back in by a spring once released.
export default function PullChain({
  threshold = 28,
  maxStretch = 120,
  gravity = 5000,
  airDrag = 0.996,
  retractStiffness = 320,
  retractDamping = 13,
  swayKick = 260,
}) {
  const reduceMotion = useReducedMotion();
  const { theme, toggle } = useTheme();
  const dark = theme === "dark";

  const anchorRef = useRef(null);
  const beadRef = useRef(null);
  const beadInnerRef = useRef(null);
  const beadShapeRef = useRef(null);
  const dotRefs = useRef([]);
  const params = useRef({});
  params.current = { threshold, maxStretch, gravity, airDrag, retractStiffness, retractDamping, swayKick };
  const toggleRef = useRef(toggle);
  toggleRef.current = toggle;

  const lastPress = useRef(-Infinity);
  const sim = useRef(null);
  if (!sim.current) {
    sim.current = {
      nodes: [],
      length: 104,
      extra: 0,
      extraV: 0,
      wallX: Infinity,
      drag: null,
      raf: 0,
      last: 0,
      acc: 0,
      calmFrames: 0,
    };
  }

  function resetNodes() {
    const s = sim.current;
    s.length = chainLength();
    const seg = s.length / SEGMENTS;
    s.nodes = Array.from({ length: SEGMENTS + 1 }, (_, i) => ({ x: 0, y: i * seg, px: 0, py: i * seg }));
    s.extra = 0;
    s.extraV = 0;
  }

  function measureWall() {
    const rect = anchorRef.current?.getBoundingClientRect();
    if (rect) sim.current.wallX = document.documentElement.clientWidth - rect.left - 4;
  }

  function step(dt) {
    const s = sim.current;
    const p = params.current;
    const { nodes, drag } = s;
    const last = nodes.length - 1;

    if (s.keyTug) {
      // Keyboard pull: ease into the catch, give, hold a beat, let go
      const e = performance.now() - s.keyTug.t0;
      s.extraV = 0;
      const catchAt = p.threshold * CATCH_TRAVEL;
      if (e < KEY_PULL_MS) {
        s.extra = preCatch(catchAt * (1 - (1 - e / KEY_PULL_MS) ** 2), catchAt);
      } else {
        if (!s.keyTug.fired) {
          s.keyTug.fired = true;
          detent();
        }
        s.extra = preCatch(catchAt, catchAt) + SNAP;
        if (e >= KEY_PULL_MS + KEY_HOLD_MS) {
          s.keyTug = null;
          playSwitchRelease(!isDarkTheme());
        }
      }
    } else if (!drag) {
      s.extraV += (-p.retractStiffness * s.extra - p.retractDamping * s.extraV) * dt;
      s.extra = Math.max(-8, s.extra + s.extraV * dt);
    }
    const seg = (s.length + s.extra) / SEGMENTS;

    let motion = 0;
    for (let i = 1; i <= last; i++) {
      const n = nodes[i];
      if (i === last && drag) {
        n.px = n.x;
        n.py = n.y;
        n.x = drag.tx;
        n.y = drag.ty;
        continue;
      }
      const vx = (n.x - n.px) * p.airDrag;
      const vy = (n.y - n.py) * p.airDrag;
      n.px = n.x;
      n.py = n.y;
      n.x += vx;
      n.y += vy + p.gravity * dt * dt;
      motion += Math.abs(vx) + Math.abs(vy);
    }

    for (let iter = 0; iter < 24; iter++) {
      for (let i = 0; i < last; i++) {
        const a = nodes[i];
        const b = nodes[i + 1];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const d = Math.hypot(dx, dy);
        if (d <= seg || d === 0) continue;
        const wa = i === 0 ? 0 : 1;
        const wb = i + 1 === last && drag ? 0 : 1;
        if (wa + wb === 0) continue;
        const k = (d - seg) / d / (wa + wb);
        a.x += dx * k * wa;
        a.y += dy * k * wa;
        b.x -= dx * k * wb;
        b.y -= dy * k * wb;
      }
      for (let i = 1; i <= last; i++) {
        const n = nodes[i];
        if (n.x > s.wallX) n.x = s.wallX;
        if (n.y < 0) n.y = 0;
      }
    }
    return motion;
  }

  function render() {
    const s = sim.current;
    const { nodes } = s;
    const last = nodes.length - 1;

    // Dots at a fixed spacing along the rope, so fed-out chain adds beads
    let placed = 0;
    let carry = 0;
    for (let i = 0; i < last && placed < MAX_DOTS; i++) {
      const a = nodes[i];
      const b = nodes[i + 1];
      const len = Math.hypot(b.x - a.x, b.y - a.y);
      let t = carry;
      while (t <= len && placed < MAX_DOTS) {
        const f = len ? t / len : 0;
        const dot = dotRefs.current[placed++];
        dot.setAttribute("cx", (a.x + (b.x - a.x) * f).toFixed(2));
        dot.setAttribute("cy", (a.y + (b.y - a.y) * f).toFixed(2));
        dot.style.display = "";
        t += DOT_SPACING;
      }
      carry = t - len;
    }
    for (let i = placed; i < MAX_DOTS; i++) dotRefs.current[i].style.display = "none";

    const end = nodes[last];
    const prev = nodes[last - 1];
    const angle = (Math.atan2(end.x - prev.x, end.y - prev.y) * 180) / Math.PI;
    beadRef.current.style.translate = `${end.x}px ${end.y}px`;
    beadInnerRef.current.style.rotate = `${-angle}deg`;
  }

  function frame(now) {
    const s = sim.current;
    s.acc += Math.min(0.05, (now - s.last) / 1000);
    s.last = now;
    let motion = 0;
    let steps = 0;
    while (s.acc >= STEP && steps < MAX_STEPS_PER_FRAME) {
      motion += step(STEP);
      s.acc -= STEP;
      steps++;
    }
    if (steps === MAX_STEPS_PER_FRAME) s.acc = 0;
    render();

    const settled = !s.drag && !s.keyTug && motion < 0.02 && Math.abs(s.extra) < 0.05 && Math.abs(s.extraV) < 0.5;
    s.calmFrames = settled ? s.calmFrames + 1 : 0;
    if (s.calmFrames > 20) {
      s.raf = 0;
      return;
    }
    s.raf = requestAnimationFrame(frame);
  }

  function wake() {
    const s = sim.current;
    s.calmFrames = 0;
    if (s.raf || reduceMotion) return;
    s.last = performance.now();
    s.acc = 0;
    s.raf = requestAnimationFrame(frame);
  }

  function kick(vx, vy = 0) {
    const end = sim.current.nodes[SEGMENTS];
    end.px = end.x - vx * STEP;
    end.py = end.y - vy * STEP;
    wake();
  }

  // iOS only unlocks audio on a touch release, which comes after the detent
  // in a pull, so any earlier tap on the page readies the click (silently)
  useEffect(() => {
    window.addEventListener("touchend", primeSwitchSound, { once: true, passive: true });
    return () => window.removeEventListener("touchend", primeSwitchSound);
  }, []);

  useEffect(() => {
    resetNodes();
    measureWall();
    render();
    let width = window.innerWidth;
    const onResize = () => {
      measureWall();
      if (chainLength() !== sim.current.length || reduceMotion) {
        resetNodes();
        render();
      }
      if (window.innerWidth !== width) wake();
      width = window.innerWidth;
    };
    window.addEventListener("resize", onResize);
    return () => {
      window.removeEventListener("resize", onResize);
      cancelAnimationFrame(sim.current.raf);
      sim.current.raf = 0;
    };
  }, [reduceMotion]);

  function localPoint(e) {
    const rect = anchorRef.current.getBoundingClientRect();
    return { x: e.clientX - rect.left, y: e.clientY - rect.top };
  }

  // The switch gives: flip the theme on this exact frame, click, buzz, and
  // send a crisp tick through the bead and chain
  function detent() {
    toggleRef.current();
    playSwitchClick(!isDarkTheme());
    try {
      navigator.vibrate?.(12);
    } catch {
      // Vibration can be blocked by permissions policy
    }
    if (reduceMotion) return;
    beadShapeRef.current?.animate(
      [{ transform: "scale(1.22, 0.82)" }, { transform: "scale(0.94, 1.06)", offset: 0.45 }, { transform: "scale(1)" }],
      { duration: 180, easing: "cubic-bezier(0.2, 0.8, 0.3, 1)" }
    );
    const { nodes } = sim.current;
    for (let i = 1; i < nodes.length - 1; i++) {
      nodes[i].px -= (i % 2 ? 1 : -1) * 1.6 * Math.sin((Math.PI * i) / nodes.length);
    }
    wake();
  }

  // Keyboard (or assistive tech): a simulated pull through the detent
  function tug() {
    primeSwitchSound();
    if (reduceMotion) {
      detent();
      return;
    }
    if (sim.current.keyTug || sim.current.drag) return;
    sim.current.keyTug = { t0: performance.now(), fired: false };
    wake();
  }

  // A plain click or tap only jiggles the chain; switching takes a real pull
  function nudge() {
    if (reduceMotion) return;
    sim.current.extraV = 140;
    kick((Math.random() < 0.5 ? -1 : 1) * params.current.swayKick * 0.45);
  }

  // Everything that can end a drag goes through endDrag, which is safe to call
  // more than once. Besides the bead's own pointerup, a drag ends when the
  // release lands anywhere in the window, when capture is lost, when a move
  // arrives with no button held, and when the window or tab loses focus, so a
  // release the page never hears about can't leave the bead stuck to the cursor.
  const dragListeners = useRef(null);

  function onPointerDown(e) {
    lastPress.current = performance.now();
    if (e.button !== 0 || sim.current.keyTug) return;
    if (sim.current.drag) endDrag();
    primeSwitchSound();
    const el = e.currentTarget;
    try {
      el.setPointerCapture(e.pointerId);
    } catch {
      // The pointer may already be gone; the window listeners still end the drag
    }
    measureWall();
    const s = sim.current;
    const pt = localPoint(e);
    const end = s.nodes[SEGMENTS];
    s.drag = {
      pointerId: e.pointerId,
      el,
      start: pt,
      grab: { x: pt.x - end.x, y: pt.y - end.y },
      tx: end.x,
      ty: end.y,
      moved: false,
      toggled: false,
      dy: 0,
      vx: 0,
      vy: 0,
      t: performance.now(),
      lx: end.x,
      ly: end.y,
    };

    const onMove = (ev) => {
      if (ev.pointerId !== s.drag?.pointerId) return;
      if (ev.buttons === 0) endDrag();
      else dragTo(ev);
    };
    const onUp = (ev) => {
      if (ev.pointerId === s.drag?.pointerId) endDrag();
    };
    const onCancel = (ev) => {
      if (ev.pointerId === s.drag?.pointerId) endDrag(true);
    };
    const onLost = () => endDrag();
    const onBlur = () => endDrag(true);
    const onVisibility = () => {
      if (document.visibilityState === "hidden") endDrag(true);
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onCancel);
    window.addEventListener("blur", onBlur);
    document.addEventListener("visibilitychange", onVisibility);
    el.addEventListener("lostpointercapture", onLost);
    dragListeners.current = () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onCancel);
      window.removeEventListener("blur", onBlur);
      document.removeEventListener("visibilitychange", onVisibility);
      el.removeEventListener("lostpointercapture", onLost);
    };

    if (reduceMotion) return;
    s.extraV = 0;
    wake();
  }

  function dragTo(e) {
    const s = sim.current;
    const d = s.drag;
    const pt = localPoint(e);
    d.dy = pt.y - d.start.y;
    if (Math.hypot(pt.x - d.start.x, d.dy) > 4) d.moved = true;
    const p = params.current;
    const catchAt = p.threshold * CATCH_TRAVEL;
    if (reduceMotion) {
      if (!d.toggled && d.dy >= catchAt) {
        d.toggled = true;
        detent();
      }
      return;
    }

    let x = Math.min(pt.x - d.grab.x, s.wallX);
    let y = Math.max(0, pt.y - d.grab.y);
    const dist = Math.hypot(x, y);
    const over = Math.max(0, dist - s.length);
    const atCatch = preCatch(catchAt, catchAt);
    if (!d.toggled) {
      // Free travel, then building resistance; only a mostly-downward pull can
      // pass the catch
      s.extra = preCatch(over, catchAt);
      if (over >= catchAt && y > dist * 0.8) {
        d.toggled = true;
        s.extra = atCatch + SNAP;
        detent();
      }
    } else {
      // Past the catch the pull is loose again, up to maxStretch
      const room = Math.max(1, p.maxStretch - atCatch - SNAP);
      s.extra = atCatch + SNAP + room * (1 - Math.exp(-Math.max(0, over - catchAt) / room));
    }
    const reach = s.length + s.extra;
    if (dist > reach) {
      x *= reach / dist;
      y *= reach / dist;
    }

    const now = performance.now();
    const dt = Math.max(1, now - d.t) / 1000;
    d.vx = d.vx * 0.6 + ((x - d.lx) / dt) * 0.4;
    d.vy = d.vy * 0.6 + ((y - d.ly) / dt) * 0.4;
    d.t = now;
    d.lx = d.tx = x;
    d.ly = d.ty = y;
    wake();
  }

  function endDrag(cancelled = false) {
    const s = sim.current;
    const d = s.drag;
    if (!d) return;
    s.drag = null;
    lastPress.current = performance.now();
    dragListeners.current?.();
    dragListeners.current = null;
    try {
      if (d.el.hasPointerCapture(d.pointerId)) d.el.releasePointerCapture(d.pointerId);
    } catch {
      // Already released
    }
    if (d.toggled) playSwitchRelease(!isDarkTheme());
    if (reduceMotion) return;
    if (!cancelled && !d.moved && !d.toggled) {
      nudge();
      return;
    }
    const recent = !cancelled && performance.now() - d.t < 80;
    const sway = d.toggled ? params.current.swayKick * (d.vx < 0 ? -0.5 : 0.5) : 0;
    kick((recent ? d.vx : 0) + sway, recent ? d.vy : 0);
  }

  useEffect(
    () => () => {
      dragListeners.current?.();
      dragListeners.current = null;
      sim.current.drag = null;
    },
    []
  );

  function onPointerEnter(e) {
    if (reduceMotion || sim.current.drag || e.pointerType !== "mouse") return;
    kick((Math.random() < 0.5 ? -1 : 1) * 70);
  }

  // Real presses are handled by the pointer events above, and the browser's
  // click that follows them is ignored. Keyboard clicks (Enter / Space, detail
  // 0) always count, as do clicks from assistive tech that can't drag.
  function onClick(e) {
    if (e.detail !== 0 && performance.now() - lastPress.current < 1000) return;
    tug();
  }

  return (
    <div ref={anchorRef} className="pointer-events-none absolute top-0 right-7 md:right-14 z-30 text-gray-900">
      <svg aria-hidden="true" width="1" height="1" className="absolute left-0 top-0 overflow-visible">
        {Array.from({ length: MAX_DOTS }, (_, i) => (
          <circle key={i} ref={(el) => (dotRefs.current[i] = el)} r="1.1" fill="currentColor" style={{ display: "none" }} />
        ))}
      </svg>
      <button
        ref={beadRef}
        type="button"
        aria-label="Dark mode"
        aria-pressed={dark}
        aria-describedby="pull-chain-hint"
        title="Pull down to toggle dark mode"
        onPointerDown={onPointerDown}
        onPointerEnter={onPointerEnter}
        onClick={onClick}
        className="group pointer-events-auto absolute -left-[22px] -top-[22px] size-11 cursor-grab active:cursor-grabbing touch-none select-none outline-none [-webkit-tap-highlight-color:transparent]"
      >
        <span ref={beadInnerRef} aria-hidden="true" className="absolute left-1/2 top-1/2 block origin-top">
          <span
            ref={beadShapeRef}
            className="absolute -left-[6.5px] -top-px block h-4 w-[13px] rounded-full ring-offset-2 ring-offset-white transition-[scale] duration-200 group-hover:scale-110 group-focus-visible:ring-2 group-focus-visible:ring-gray-900"
            style={{ background: dark ? BEAD_OFF : BEAD_ON }}
          />
        </span>
      </button>
      <span id="pull-chain-hint" className="sr-only">
        Hold the bead and pull down to switch, or press Enter.
      </span>
    </div>
  );
}
