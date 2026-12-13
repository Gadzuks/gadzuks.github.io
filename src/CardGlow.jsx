import { useEffect, useRef, useCallback } from "react";
import { isDarkTheme } from "./useTheme";

const GLOW_RADIUS = 350;
const EASE = 0.1;

export default function CardGlow({ accentColor = "sky", className = "" }) {
  const canvasRef = useRef(null);
  const mouseRef = useRef({ x: -1000, y: -1000 });
  const currentRef = useRef({ x: -1000, y: -1000 });
  const rafRef = useRef(null);
  const isVisibleRef = useRef(false);
  const reducedMotion = useRef(false);

  const getGlowColor = useCallback((dark) => {
    const lightColors = {
      sky: { r: 56, g: 189, b: 248, a: 0.22 },
      indigo: { r: 129, g: 140, b: 248, a: 0.22 },
      emerald: { r: 52, g: 211, b: 153, a: 0.18 },
      orange: { r: 251, g: 146, b: 60, a: 0.18 },
    };
    const darkColors = {
      sky: { r: 56, g: 189, b: 248, a: 0.35 },
      indigo: { r: 129, g: 140, b: 248, a: 0.35 },
      emerald: { r: 52, g: 211, b: 153, a: 0.3 },
      orange: { r: 251, g: 146, b: 60, a: 0.3 },
    };
    const colors = dark ? darkColors : lightColors;
    return colors[accentColor] || colors.sky;
  }, [accentColor]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    reducedMotion.current = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    
    const ctx = canvas.getContext("2d");
    const rect = canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    
    canvas.width = rect.width * dpr;
    canvas.height = rect.height * dpr;
    ctx.scale(dpr, dpr);

    const draw = () => {
      const { width, height } = canvas.getBoundingClientRect();
      ctx.clearRect(0, 0, width, height);
      
      const dark = isDarkTheme();
      const color = getGlowColor(dark);

      if (reducedMotion.current) {
        const gradient = ctx.createRadialGradient(
          width * 0.7, height * 0.3, 0,
          width * 0.7, height * 0.3, GLOW_RADIUS * 1.5
        );
        gradient.addColorStop(0, `rgba(${color.r}, ${color.g}, ${color.b}, ${color.a * 0.5})`);
        gradient.addColorStop(1, "rgba(0, 0, 0, 0)");
        ctx.fillStyle = gradient;
        ctx.fillRect(0, 0, width, height);
        return;
      }

      currentRef.current.x += (mouseRef.current.x - currentRef.current.x) * EASE;
      currentRef.current.y += (mouseRef.current.y - currentRef.current.y) * EASE;

      const { x, y } = currentRef.current;

      const gradient = ctx.createRadialGradient(x, y, 0, x, y, GLOW_RADIUS);
      gradient.addColorStop(0, `rgba(${color.r}, ${color.g}, ${color.b}, ${color.a})`);
      gradient.addColorStop(0.5, `rgba(${color.r}, ${color.g}, ${color.b}, ${color.a * 0.4})`);
      gradient.addColorStop(1, "rgba(0, 0, 0, 0)");

      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, width, height);

      if (isVisibleRef.current) {
        rafRef.current = requestAnimationFrame(draw);
      }
    };

    const observer = new IntersectionObserver(
      ([entry]) => {
        isVisibleRef.current = entry.isIntersecting;
        if (entry.isIntersecting && !reducedMotion.current) {
          rafRef.current = requestAnimationFrame(draw);
        }
      },
      { threshold: 0 }
    );
    observer.observe(canvas);

    const handleMouseMove = (e) => {
      const rect = canvas.getBoundingClientRect();
      mouseRef.current = {
        x: e.clientX - rect.left,
        y: e.clientY - rect.top,
      };
    };

    const handleMouseLeave = () => {
      mouseRef.current = { x: -1000, y: -1000 };
    };

    const handleTouchMove = (e) => {
      if (e.touches.length > 0) {
        const rect = canvas.getBoundingClientRect();
        const touch = e.touches[0];
        mouseRef.current = {
          x: touch.clientX - rect.left,
          y: touch.clientY - rect.top,
        };
      }
    };

    const handleTouchEnd = () => {
      mouseRef.current = { x: -1000, y: -1000 };
    };

    const handleResize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = rect.width * dpr;
      canvas.height = rect.height * dpr;
      ctx.scale(dpr, dpr);
    };

    const parent = canvas.parentElement;
    parent?.addEventListener("mousemove", handleMouseMove);
    parent?.addEventListener("mouseleave", handleMouseLeave);
    parent?.addEventListener("touchmove", handleTouchMove, { passive: true });
    parent?.addEventListener("touchend", handleTouchEnd);
    window.addEventListener("resize", handleResize);

    if (reducedMotion.current) {
      draw();
    }

    return () => {
      observer.disconnect();
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      parent?.removeEventListener("mousemove", handleMouseMove);
      parent?.removeEventListener("mouseleave", handleMouseLeave);
      parent?.removeEventListener("touchmove", handleTouchMove);
      parent?.removeEventListener("touchend", handleTouchEnd);
      window.removeEventListener("resize", handleResize);
    };
  }, [getGlowColor]);

  return (
    <canvas
      ref={canvasRef}
      className={`absolute inset-0 w-full h-full pointer-events-none ${className}`}
      aria-hidden="true"
    />
  );
}
