import { useEffect, useState } from "react";

export function prefersReducedMotion() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export function useReducedMotion() {
  const [reduced, setReduced] = useState(prefersReducedMotion);
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const onChange = () => setReduced(mq.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);
  return reduced;
}

// The full document height, kept current, for layers that cover the page
export function useDocumentHeight() {
  const [height, setHeight] = useState(() => document.documentElement.scrollHeight);
  useEffect(() => {
    const update = () => setHeight(document.documentElement.scrollHeight);
    const ro = new ResizeObserver(update);
    ro.observe(document.body);
    window.addEventListener("resize", update);
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", update);
    };
  }, []);
  return height;
}

const INTERACTIVE =
  'a, button, input, textarea, select, label, summary, video, img, canvas, dialog, [role="button"], [tabindex], [data-lens-ui], [data-lens-piece], [data-build="carry"]';

// Whether a pointer landed on bare page: no control, no draggable photo, no
// clickable crab, and no text of its own (so text selection still works)
export function isEmptyPageTarget(el) {
  if (!(el instanceof Element)) return false;
  if (el.closest(INTERACTIVE)) return false;
  const cursor = getComputedStyle(el).cursor;
  if (cursor === "pointer" || cursor === "grab" || cursor === "text") return false;
  for (const node of el.childNodes) {
    if (node.nodeType === Node.TEXT_NODE && node.textContent.trim()) return false;
  }
  return true;
}
