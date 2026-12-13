import { useRef, useEffect, useCallback } from "react";

const GRID_SPACING = 16;
const DOT_RADIUS = 1;
const GLOW_RADIUS = 160;
const FADE_SPEED = 0.08;
const AMBIENT_SPEED = 0.001;

export default function DotGrid({ className = "" }) {
  const canvasRef = useRef(null);
  const stateRef = useRef({
    mouse: { x: -1000, y: -1000 },
    targetMouse: { x: -1000, y: -1000 },
    dots: [],
    isVisible: true,
    isTouch: false,
    animationId: null,
    ambientPhase: 0,
  });

  const initDots = useCallback((width, height) => {
    const dots = [];
    const cols = Math.ceil(width / GRID_SPACING) + 1;
    const rows = Math.ceil(height / GRID_SPACING) + 1;
    const offsetX = (width - (cols - 1) * GRID_SPACING) / 2;
    const offsetY = (height - (rows - 1) * GRID_SPACING) / 2;

    for (let row = 0; row < rows; row++) {
      for (let col = 0; col < cols; col++) {
        dots.push({
          x: offsetX + col * GRID_SPACING,
          y: offsetY + row * GRID_SPACING,
          brightness: 0,
          targetBrightness: 0,
        });
      }
    }
    return dots;
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d", { alpha: true });
    const state = stateRef.current;

    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = window.devicePixelRatio || 1;
      canvas.width = rect.width * dpr;
      canvas.height = rect.height * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      state.dots = initDots(rect.width, rect.height);
    };

    const isDark = () =>
      document.documentElement.classList.contains("dark");

    const draw = () => {
      const rect = canvas.getBoundingClientRect();
      ctx.clearRect(0, 0, rect.width, rect.height);

      const dark = isDark();
      const baseAlpha = dark ? 0.04 : 0.05;
      const glowAlpha = dark ? 0.35 : 0.4;
      const dotColor = dark ? "150, 150, 150" : "100, 110, 140";

      for (const dot of state.dots) {
        const alpha = baseAlpha + dot.brightness * (glowAlpha - baseAlpha);
        const radius = DOT_RADIUS + dot.brightness * 0.4;
        ctx.beginPath();
        ctx.arc(dot.x, dot.y, radius, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${dotColor}, ${alpha})`;
        ctx.fill();
      }
    };

    const update = () => {
      state.mouse.x += (state.targetMouse.x - state.mouse.x) * FADE_SPEED;
      state.mouse.y += (state.targetMouse.y - state.mouse.y) * FADE_SPEED;

      const isAmbient = state.isTouch || state.targetMouse.x < -500;

      if (isAmbient) {
        state.ambientPhase += AMBIENT_SPEED;
      }

      for (const dot of state.dots) {
        if (prefersReducedMotion) {
          dot.brightness = 0;
          continue;
        }

        if (isAmbient) {
          const wave =
            Math.sin(dot.x * 0.02 + dot.y * 0.02 + state.ambientPhase) *
              0.5 +
            0.5;
          dot.targetBrightness = wave * 0.15;
        } else {
          const dx = dot.x - state.mouse.x;
          const dy = dot.y - state.mouse.y;
          const dist = Math.sqrt(dx * dx + dy * dy);
          dot.targetBrightness =
            dist < GLOW_RADIUS
              ? Math.pow(1 - dist / GLOW_RADIUS, 2)
              : 0;
        }

        dot.brightness +=
          (dot.targetBrightness - dot.brightness) * FADE_SPEED;
      }
    };

    const loop = () => {
      if (!state.isVisible) {
        state.animationId = requestAnimationFrame(loop);
        return;
      }
      update();
      draw();
      state.animationId = requestAnimationFrame(loop);
    };

    const onMouseMove = (e) => {
      if (state.isTouch) return;
      const rect = canvas.getBoundingClientRect();
      state.targetMouse.x = e.clientX - rect.left;
      state.targetMouse.y = e.clientY - rect.top;
    };

    const onMouseLeave = () => {
      state.targetMouse.x = -1000;
      state.targetMouse.y = -1000;
    };

    const onTouchStart = () => {
      state.isTouch = true;
    };

    const observer = new IntersectionObserver(
      ([entry]) => {
        state.isVisible = entry.isIntersecting;
      },
      { threshold: 0 }
    );

    resize();
    draw(); // Initial draw
    observer.observe(canvas);
    window.addEventListener("resize", resize);
    canvas.addEventListener("mousemove", onMouseMove);
    canvas.addEventListener("mouseleave", onMouseLeave);
    canvas.addEventListener("touchstart", onTouchStart, { passive: true });

    if (!prefersReducedMotion) {
      loop();
    }

    return () => {
      if (state.animationId) cancelAnimationFrame(state.animationId);
      observer.disconnect();
      window.removeEventListener("resize", resize);
      canvas.removeEventListener("mousemove", onMouseMove);
      canvas.removeEventListener("mouseleave", onMouseLeave);
      canvas.removeEventListener("touchstart", onTouchStart);
    };
  }, [initDots]);

  return (
    <canvas
      ref={canvasRef}
      className={`pointer-events-auto absolute inset-0 h-full w-full ${className}`}
      aria-hidden="true"
    />
  );
}
