import { useCallback, useEffect, useRef, useState } from "react";
import { DEFAULT_LENS, findLens } from "./registry";

const loadedFonts = new Set();

function loadFonts(lens) {
  if (!lens?.fonts || loadedFonts.has(lens.id)) return;
  loadedFonts.add(lens.id);
  const link = document.createElement("link");
  link.rel = "stylesheet";
  link.href = `https://fonts.googleapis.com/css2?${lens.fonts}&display=swap`;
  document.head.appendChild(link);
}

// Fetch a lens's code, CSS and fonts ahead of a click (on hover or focus)
export function preloadLens(id) {
  const lens = findLens(id);
  if (!lens?.load) return Promise.resolve();
  loadFonts(lens);
  return lens.load().catch(() => {});
}

// Like the theme, the lens starts at default on every page view and is never
// saved. Escape leaves a lens, unless a dialog is open (Escape closes that) or
// a lens already used the key, e.g. to deselect RTS units.
export default function useLens() {
  const [lens, setLensState] = useState(DEFAULT_LENS);
  const request = useRef(0);

  const setLens = useCallback(async (id) => {
    const token = ++request.current;
    if (id !== DEFAULT_LENS) await preloadLens(id);
    if (token !== request.current) return;
    const root = document.documentElement;
    if (id === DEFAULT_LENS) delete root.dataset.lens;
    else root.dataset.lens = id;
    setLensState(id);
  }, []);

  useEffect(() => {
    if (lens === DEFAULT_LENS) return;
    const onKeyDown = (e) => {
      if (e.key !== "Escape" || e.defaultPrevented) return;
      if (document.querySelector("dialog[open]")) return;
      setLens(DEFAULT_LENS);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [lens, setLens]);

  return { lens, setLens };
}
