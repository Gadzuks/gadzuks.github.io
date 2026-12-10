import { useEffect, useRef, useState } from "react";
import { motion, animate, useDragControls, useMotionValue } from "motion/react";

export default function DraggablePhoto({
  src340,
  src680,
  largeWidth = 680,
  placeholder,
  alt = "",
  initialRotation,
  dragScale,
  hoverScale,
  dragElastic,
  dragPower,
  dragTimeConstant,
  photoStyle,
  onBringToFront,
}) {
  const [zIndex, setZIndex] = useState(photoStyle.zIndex ?? 1);
  const [loaded, setLoaded] = useState(false);
  const outerRef = useRef(null);
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const rotate = useMotionValue(initialRotation);
  const dragControls = useDragControls();
  const endHold = useRef(null);

  useEffect(() => () => endHold.current?.(), []);

  function handleDragStart() {
    if (onBringToFront) {
      const newZ = onBringToFront();
      setZIndex(newZ);
    }
  }

  // The cursors carry the photo in and wiggle it by writing a transform on the
  // outer layer. When someone grabs it, fold that transform into the drag
  // layer (so nothing moves under the pointer) and mark the photo as held,
  // which tells the cursors to let go of it.
  function takeOver() {
    const outer = outerRef.current;
    if (outer.style.transform) {
      const m = new DOMMatrixReadOnly(getComputedStyle(outer).transform);
      const angle = Math.atan2(m.b, m.a);
      const cos = Math.cos(angle);
      const sin = Math.sin(angle);
      const ix = x.get();
      const iy = y.get();
      x.set(m.e + cos * ix - sin * iy);
      y.set(m.f + sin * ix + cos * iy);
      rotate.set(rotate.get() + (angle * 180) / Math.PI);
      outer.style.transform = "";
    }
    outer.dataset.held = "";
  }

  // Motion ends the drag on a pointerup or pointercancel that reaches window.
  // These cover the releases it never hears about (focus loss, a hidden tab,
  // lost capture, a release outside the window that only shows up as a move
  // with no button held), and keep the cursors' synthetic pointer events from
  // steering a held photo.
  function onPointerDownCapture(e) {
    if (e.button !== 0) return;
    endHold.current?.();
    takeOver();
    const el = e.currentTarget;
    const pointerId = e.pointerId;
    try {
      el.setPointerCapture(pointerId);
    } catch {
      // The pointer may already be gone; the listeners below still end the hold
    }

    const release = () => {
      dragControls.stop();
      finish();
    };
    const blockSynthetic = (ev) => {
      if (!ev.isTrusted) ev.stopImmediatePropagation();
    };
    const onMove = (ev) => {
      if (ev.isTrusted && ev.pointerId === pointerId && ev.buttons === 0) release();
    };
    const onUp = (ev) => {
      if (ev.isTrusted && ev.pointerId === pointerId) finish();
    };
    const onVisibility = () => {
      if (document.visibilityState === "hidden") release();
    };
    const synthetic = ["pointermove", "pointerup", "pointercancel"];
    synthetic.forEach((type) => window.addEventListener(type, blockSynthetic, true));
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
    window.addEventListener("blur", release);
    document.addEventListener("visibilitychange", onVisibility);
    el.addEventListener("lostpointercapture", release);

    function finish() {
      synthetic.forEach((type) => window.removeEventListener(type, blockSynthetic, true));
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
      window.removeEventListener("blur", release);
      document.removeEventListener("visibilitychange", onVisibility);
      el.removeEventListener("lostpointercapture", release);
      try {
        if (el.hasPointerCapture(pointerId)) el.releasePointerCapture(pointerId);
      } catch {
        // Already released
      }
      delete outerRef.current?.dataset.held;
      endHold.current = null;
      // Ease out any tilt picked up mid-carry
      if (Math.abs(rotate.get() - initialRotation) > 0.1) {
        animate(rotate, initialRotation, { type: "spring", stiffness: 200, damping: 20 });
      }
    }
    endHold.current = finish;
  }

  return (
    // Outer: positioning + centering (CSS translate). A cursor drags the photo
    // in and drops it (`data-build="carry"`), so there is no entrance here.
    <div
      ref={outerRef}
      className="absolute"
      data-build="carry"
      data-play="nudge"
      style={{
        left: photoStyle.left,
        top: photoStyle.top,
        width: photoStyle.width,
        translate: "-50% -50%",
        zIndex,
        pointerEvents: "auto",
      }}
    >
      {/* Inner: drag + rotation + visual styling */}
      <motion.div
        drag
        dragControls={dragControls}
        dragElastic={dragElastic}
        dragTransition={{
          power: dragPower,
          timeConstant: dragTimeConstant,
        }}
        whileDrag={{
          scale: dragScale,
          boxShadow: "0 20px 40px rgba(0,0,0,0.15)",
        }}
        whileHover={{ scale: hoverScale }}
        onDragStart={handleDragStart}
        onPointerDownCapture={onPointerDownCapture}
        draggable={false}
        className="relative rounded-2xl overflow-hidden shadow-xl cursor-grab active:cursor-grabbing select-none touch-none"
        style={{
          aspectRatio: photoStyle.aspectRatio,
          x,
          y,
          rotate,
        }}
      >
        {/* Blur placeholder — renders instantly from base64 */}
        <img
          src={placeholder}
          alt=""
          draggable={false}
          className="absolute inset-0 w-full h-full object-cover"
          style={{
            filter: "blur(20px)",
            transform: "scale(1.1)",
            opacity: loaded ? 0 : 1,
            transition: "opacity 0.4s ease-out",
          }}
        />
        {/* Real image with responsive srcset */}
        <img
          srcSet={`${src340} 340w, ${src680} ${largeWidth}w`}
          sizes={photoStyle.width}
          alt={alt}
          draggable={false}
          onLoad={() => setLoaded(true)}
          className="w-full h-full object-cover"
          style={{
            opacity: loaded ? 1 : 0,
            transition: "opacity 0.4s ease-out",
          }}
        />
      </motion.div>
    </div>
  );
}
