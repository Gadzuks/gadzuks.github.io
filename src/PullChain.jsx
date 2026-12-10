import { useEffect, useRef } from "react";
import { useReducedMotion } from "motion/react";
import useTheme from "./useTheme";

const SEGMENTS = 20;
const DOT_SPACING = 5;
const MAX_DOTS = 64;
const STEP = 1 / 120;
const MAX_STEPS_PER_FRAME = 6;

// Bright bead while the lights are on, dimmer once they're off
const BEAD_ON = "radial-gradient(circle at 35% 30%, #FFD2A8 0%, #FB923C 45%, #EA6A1A 100%)";
const BEAD_OFF = "radial-gradient(circle at 35% 30%, #C9A68A 0%, #9A6A4A 50%, #6B4630 100%)";

const chainLength = () => (window.innerWidth < 768 ? 84 : 104);

// A Verlet rope: SEGMENTS + 1 point masses under gravity and air drag, held
// together by max-distance constraints and pinned at the top edge. Pulling the
// bead past the rope's length feeds extra chain out of the anchor (like a real
// pull switch); that slack is reeled back in by a spring once released.
export default function PullChain({
  threshold = 28,
  maxStretch = 70,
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

    if (!drag) {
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

    const settled = !s.drag && motion < 0.02 && Math.abs(s.extra) < 0.05 && Math.abs(s.extraV) < 0.5;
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

  // Keyboard: a quick simulated tug that feeds a little chain out and switches
  function tug() {
    toggleRef.current();
    if (reduceMotion) return;
    sim.current.extraV = 420;
    kick((Math.random() < 0.5 ? -1 : 1) * params.current.swayKick * 0.6);
  }

  // A plain click or tap only jiggles the chain; switching takes a real pull
  function nudge() {
    if (reduceMotion) return;
    sim.current.extraV = 140;
    kick((Math.random() < 0.5 ? -1 : 1) * params.current.swayKick * 0.45);
  }

  function onPointerDown(e) {
    lastPress.current = performance.now();
    if (e.button !== 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    measureWall();
    const s = sim.current;
    const pt = localPoint(e);
    const end = s.nodes[SEGMENTS];
    s.drag = {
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
    if (reduceMotion) return;
    s.extraV = 0;
    wake();
  }

  function onPointerMove(e) {
    const s = sim.current;
    const d = s.drag;
    if (!d) return;
    const pt = localPoint(e);
    d.dy = pt.y - d.start.y;
    if (Math.hypot(pt.x - d.start.x, d.dy) > 4) d.moved = true;
    if (reduceMotion) return;
    const p = params.current;

    let x = Math.min(pt.x - d.grab.x, s.wallX);
    let y = Math.max(0, pt.y - d.grab.y);
    const dist = Math.hypot(x, y);
    const over = dist - s.length;
    s.extra = over > 0 ? p.maxStretch * (1 - Math.exp(-over / p.maxStretch)) : 0;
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

    if (!d.toggled && y - s.length >= p.threshold) {
      d.toggled = true;
      toggleRef.current();
    }
    wake();
  }

  function onPointerUp() {
    lastPress.current = performance.now();
    const s = sim.current;
    const d = s.drag;
    s.drag = null;
    if (!d) return;
    if (reduceMotion) {
      if (d.dy >= params.current.threshold) toggleRef.current();
      return;
    }
    if (!d.moved && !d.toggled) {
      nudge();
      return;
    }
    const recent = performance.now() - d.t < 80;
    const sway = d.toggled ? params.current.swayKick * (d.vx < 0 ? -0.5 : 0.5) : 0;
    kick((recent ? d.vx : 0) + sway, recent ? d.vy : 0);
  }

  function onPointerCancel() {
    lastPress.current = performance.now();
    if (!sim.current.drag) return;
    sim.current.drag = null;
    wake();
  }

  function onPointerEnter(e) {
    if (reduceMotion || sim.current.drag || e.pointerType !== "mouse") return;
    kick((Math.random() < 0.5 ? -1 : 1) * 70);
  }

  // Real presses are handled by the pointer events above, and the browser's
  // click that follows them is ignored. A click without one comes from the
  // keyboard (Enter / Space) or assistive tech, which can't drag.
  function onClick() {
    if (performance.now() - lastPress.current < 1000) return;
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
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerCancel}
        onPointerEnter={onPointerEnter}
        onClick={onClick}
        className="group pointer-events-auto absolute -left-[22px] -top-[22px] size-11 cursor-grab active:cursor-grabbing touch-none select-none outline-none [-webkit-tap-highlight-color:transparent]"
      >
        <span ref={beadInnerRef} aria-hidden="true" className="absolute left-1/2 top-1/2 block origin-top">
          <span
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
