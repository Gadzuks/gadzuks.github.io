import { useRef } from "react";
import { motion, animate, useMotionValue, useTransform, useReducedMotion } from "motion/react";
import useTheme from "./useTheme";

const CHAIN_LENGTH = 96;
const BEAD = 16;

// Bright bead while the lights are on, dimmer once they're off
const BEAD_ON = "radial-gradient(circle at 35% 30%, #FFD2A8 0%, #FB923C 45%, #EA6A1A 100%)";
const BEAD_OFF = "radial-gradient(circle at 35% 30%, #C9A68A 0%, #9A6A4A 50%, #6B4630 100%)";

export default function PullChain({
  threshold = 28,
  maxStretch = 70,
  stiffness = 520,
  damping = 12,
  swayKick = 36,
}) {
  const reduceMotion = useReducedMotion();
  const { theme, toggle } = useTheme({ animate: !reduceMotion });
  const dark = theme === "dark";

  const pull = useMotionValue(0);
  const swing = useMotionValue(0);
  const chainHeight = useTransform(pull, (p) => CHAIN_LENGTH + p);
  const drag = useRef(null);
  const pullAnim = useRef(null);

  const spring = { type: "spring", stiffness, damping };

  function springBack(velocity = 0, swingVelocity = swing.getVelocity()) {
    pullAnim.current?.stop();
    pullAnim.current = animate(pull, 0, { ...spring, velocity });
    animate(swing, 0, { type: "spring", stiffness: 120, damping: 4, velocity: swingVelocity });
  }

  // Click or keyboard: a quick tug down and back, with a little sway
  function tug() {
    toggle();
    if (reduceMotion) return;
    pullAnim.current?.stop();
    pullAnim.current = animate(pull, threshold + 6, { duration: 0.12, ease: "easeOut" });
    const direction = Math.random() < 0.5 ? -1 : 1;
    pullAnim.current.then(() => springBack(0, swayKick * direction));
  }

  function onPointerDown(e) {
    if (e.button !== 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    pullAnim.current?.stop();
    drag.current = { x: e.clientX, y: e.clientY, dx: 0, dy: 0, moved: false, toggled: false };
  }

  function onPointerMove(e) {
    const d = drag.current;
    if (!d) return;
    d.dx = e.clientX - d.x;
    d.dy = e.clientY - d.y;
    if (Math.hypot(d.dx, d.dy) > 4) d.moved = true;
    if (reduceMotion) return;

    // Exponential rubber band: free at first, stiffer the further it goes
    const stretched = maxStretch * (1 - Math.exp(-Math.max(0, d.dy) / maxStretch));
    pull.set(stretched);
    const angle = (Math.atan2(d.dx, CHAIN_LENGTH + stretched + BEAD) * 180) / Math.PI;
    swing.set(Math.max(-35, Math.min(35, angle * 0.8)));

    if (!d.toggled && stretched >= threshold) {
      d.toggled = true;
      toggle();
    }
  }

  function onPointerUp() {
    const d = drag.current;
    drag.current = null;
    if (!d) return;
    if (reduceMotion) {
      if (!d.moved || d.dy >= threshold) toggle();
      return;
    }
    if (!d.moved && !d.toggled) {
      tug();
      return;
    }
    const kick = d.toggled ? swayKick * (d.dx < 0 ? 1 : -1) : 0;
    springBack(pull.getVelocity(), swing.getVelocity() + kick);
  }

  function onPointerCancel() {
    if (!drag.current) return;
    drag.current = null;
    if (!reduceMotion) springBack();
  }

  function onPointerEnter(e) {
    if (reduceMotion || drag.current || e.pointerType !== "mouse") return;
    pullAnim.current?.stop();
    pullAnim.current = animate(pull, 4, spring);
  }

  function onPointerLeave() {
    if (reduceMotion || drag.current) return;
    springBack();
  }

  // Pointer input is handled above; this catches Enter / Space (detail 0)
  function onClick(e) {
    if (e.detail !== 0) return;
    tug();
  }

  return (
    <div className="pointer-events-none absolute inset-x-0 top-0 z-30">
      <div className="relative mx-auto max-w-6xl">
        <div className="absolute top-0 right-6 md:right-16 lg:right-24 origin-top-right scale-[0.8] md:scale-100">
          <button
            type="button"
            aria-label="Dark mode"
            aria-pressed={dark}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            onPointerCancel={onPointerCancel}
            onPointerEnter={onPointerEnter}
            onPointerLeave={onPointerLeave}
            onClick={onClick}
            className="group pointer-events-auto relative block w-11 cursor-grab active:cursor-grabbing touch-none select-none outline-none text-gray-900 [-webkit-tap-highlight-color:transparent]"
            style={{ height: CHAIN_LENGTH + BEAD + 12 }}
          >
            <motion.span
              aria-hidden="true"
              className="absolute inset-0 block"
              style={{ rotate: swing, originX: "50%", originY: 0 }}
            >
              <motion.span
                className="absolute left-1/2 top-0 block w-1 -translate-x-1/2"
                style={{
                  height: chainHeight,
                  backgroundImage: "radial-gradient(circle, currentColor 1.1px, transparent 1.5px)",
                  backgroundSize: "4px 5px",
                  backgroundPosition: "center bottom",
                  backgroundRepeat: "repeat-y",
                }}
              />
              <motion.span
                className="absolute left-1/2 block -translate-x-1/2 rounded-full ring-offset-2 ring-offset-white transition-[scale] duration-200 group-hover:scale-110 group-focus-visible:ring-2 group-focus-visible:ring-gray-900"
                style={{
                  top: CHAIN_LENGTH - 1,
                  width: BEAD - 3,
                  height: BEAD,
                  y: pull,
                  background: dark ? BEAD_OFF : BEAD_ON,
                }}
              />
            </motion.span>
          </button>
        </div>
      </div>
    </div>
  );
}
