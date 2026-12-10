import { useRef } from "react";
import { motion, animate, useMotionValue, useTransform, useReducedMotion } from "motion/react";
import useTheme from "./useTheme";

// Fixture geometry, in px (the SVG viewBox is 1:1 with these)
const BULB_CENTER = { x: 32, y: 79 };
const CHAIN_ANCHOR = { x: 51, y: 53 };
const CHAIN_LENGTH = 52;
const BEAD = 16;

const WARM = "#FFE29A";
const FILAMENT = "#F97316";
const BEAD_COLOR = "#FB923C";

export default function HangingLamp({
  threshold = 28,
  maxStretch = 70,
  stiffness = 520,
  damping = 12,
  swayKick = 36,
}) {
  const reduceMotion = useReducedMotion();
  const { theme, toggle } = useTheme({ animate: !reduceMotion });
  const on = theme === "light";

  const pull = useMotionValue(0);
  const swing = useMotionValue(0);
  const sway = useMotionValue(0);
  const chainHeight = useTransform(pull, (p) => CHAIN_LENGTH + p);
  const drag = useRef(null);
  const pullAnim = useRef(null);

  const spring = { type: "spring", stiffness, damping };

  function springBack(velocity = 0) {
    pullAnim.current?.stop();
    pullAnim.current = animate(pull, 0, { ...spring, velocity });
    animate(swing, 0, { type: "spring", stiffness: 140, damping: 5, velocity: swing.getVelocity() });
  }

  function kickSway(direction) {
    if (reduceMotion) return;
    animate(sway, 0, { type: "spring", stiffness: 90, damping: 4, velocity: swayKick * direction });
  }

  function flip(direction = Math.random() < 0.5 ? -1 : 1) {
    toggle();
    kickSway(direction);
  }

  // Click or keyboard: a quick tug down and back
  function tug() {
    if (reduceMotion) return;
    pullAnim.current?.stop();
    pullAnim.current = animate(pull, threshold + 6, { duration: 0.12, ease: "easeOut" });
    pullAnim.current.then(() => springBack());
    animate(swing, 0, { type: "spring", stiffness: 140, damping: 5, velocity: (Math.random() - 0.5) * 60 });
  }

  function onPointerDown(e) {
    if (e.button !== 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    pullAnim.current?.stop();
    drag.current = { x: e.clientX, y: e.clientY, moved: false, toggled: false };
  }

  function onPointerMove(e) {
    const d = drag.current;
    if (!d) return;
    const dx = e.clientX - d.x;
    const dy = e.clientY - d.y;
    if (Math.hypot(dx, dy) > 4) d.moved = true;
    d.dy = dy;
    if (reduceMotion) return;

    // Exponential rubber band: free at first, stiffer the further it goes
    const stretched = maxStretch * (1 - Math.exp(-Math.max(0, dy) / maxStretch));
    pull.set(stretched);
    const angle = (Math.atan2(dx, CHAIN_LENGTH + stretched + BEAD) * 180) / Math.PI;
    swing.set(Math.max(-35, Math.min(35, angle * 0.8)));

    if (!d.toggled && stretched >= threshold) {
      d.toggled = true;
      flip(dx < 0 ? 1 : -1);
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
      flip();
      return;
    }
    springBack(pull.getVelocity());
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
    flip();
  }

  return (
    <div className="pointer-events-none absolute inset-x-0 top-0 z-30">
      <div className="relative mx-auto max-w-6xl">
        <div className="absolute top-0 right-6 md:right-16 lg:right-24 origin-top-right scale-[0.8] md:scale-100">
          <motion.div
            className="text-gray-900"
            style={{ rotate: sway, originX: "50%", originY: 0 }}
          >
            <div aria-hidden="true" className="mx-auto h-6 md:h-12 w-[1.5px] bg-current" />
            <div className="relative w-16 h-24">
              {/* Warm glow, only while the light is on */}
              <motion.div
                aria-hidden="true"
                className="absolute w-64 h-64 -translate-x-1/2 -translate-y-1/2 rounded-full"
                style={{
                  left: BULB_CENTER.x,
                  top: BULB_CENTER.y,
                  background:
                    "radial-gradient(circle, rgba(255,196,102,0.5) 0%, rgba(255,186,90,0.2) 30%, rgba(255,186,90,0) 68%)",
                }}
                initial={false}
                animate={{ opacity: on ? (reduceMotion ? 1 : [0, 0.85, 0.35, 1]) : 0 }}
                transition={
                  reduceMotion
                    ? { duration: 0 }
                    : on
                      ? { duration: 0.45, times: [0, 0.2, 0.4, 1] }
                      : { duration: 0.2 }
                }
              />

              <svg viewBox="0 0 64 96" className="relative w-16 h-24 overflow-visible" aria-hidden="true">
                {/* Cord down to the socket */}
                <line x1="32" y1="0" x2="32" y2="45" stroke="currentColor" strokeWidth="1.5" />

                {/* Pull-chain tab on the socket */}
                <path d="M38 50.5h10.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                <circle cx={CHAIN_ANCHOR.x} cy={CHAIN_ANCHOR.y - 2} r="2.2" fill="none" stroke="currentColor" strokeWidth="1.3" />

                {/* Glass */}
                <path
                  d="M27 57C27 64 18 67 18 79A14 14 0 0 0 46 79C46 67 37 64 37 57Z"
                  fill="currentColor"
                  fillOpacity="0.04"
                />
                <motion.path
                  d="M27 57C27 64 18 67 18 79A14 14 0 0 0 46 79C46 67 37 64 37 57Z"
                  fill={WARM}
                  initial={false}
                  animate={{ fillOpacity: on ? 1 : 0 }}
                  transition={{ duration: reduceMotion ? 0 : on ? 0.3 : 0.2 }}
                />
                <path
                  d="M27 57C27 64 18 67 18 79A14 14 0 0 0 46 79C46 67 37 64 37 57Z"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinejoin="round"
                />

                {/* Filament: dim when off, glowing orange when on */}
                <g fill="none" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M29.5 59v13M34.5 59v13" stroke="currentColor" strokeOpacity="0.45" />
                  <path d="M29.5 72q1.25-3.5 2.5 0q1.25 3.5 2.5 0" stroke="currentColor" strokeOpacity="0.45" />
                  <motion.path
                    d="M29.5 72q1.25-3.5 2.5 0q1.25 3.5 2.5 0"
                    stroke={FILAMENT}
                    strokeWidth="1.6"
                    initial={false}
                    animate={{ opacity: on ? 1 : 0 }}
                    transition={{ duration: reduceMotion ? 0 : 0.25 }}
                  />
                </g>

                {/* Glass highlight */}
                <path d="M22.5 77a10 10 0 0 1 3.5-7" fill="none" stroke="currentColor" strokeOpacity="0.3" strokeWidth="1.2" strokeLinecap="round" />

                {/* Socket */}
                <rect x="25" y="44" width="14" height="15" rx="2.5" fill="currentColor" />
                <path d="M25.5 49.5h13M25.5 53.5h13" style={{ stroke: "var(--color-white, #fff)" }} strokeOpacity="0.35" strokeWidth="1" />
              </svg>

              {/* Pull chain + bead: the actual toggle */}
              <button
                type="button"
                aria-label="Dark mode"
                aria-pressed={!on}
                onPointerDown={onPointerDown}
                onPointerMove={onPointerMove}
                onPointerUp={onPointerUp}
                onPointerCancel={onPointerCancel}
                onPointerEnter={onPointerEnter}
                onPointerLeave={onPointerLeave}
                onClick={onClick}
                className="group pointer-events-auto absolute w-11 -translate-x-1/2 cursor-grab active:cursor-grabbing touch-none select-none outline-none [-webkit-tap-highlight-color:transparent]"
                style={{ left: CHAIN_ANCHOR.x, top: CHAIN_ANCHOR.y, height: CHAIN_LENGTH + BEAD + 12 }}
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
                      background: `radial-gradient(circle at 35% 30%, #FFD2A8 0%, ${BEAD_COLOR} 45%, #EA6A1A 100%)`,
                    }}
                  />
                </motion.span>
              </button>
            </div>
          </motion.div>
        </div>
      </div>
    </div>
  );
}
