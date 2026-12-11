import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { playNote } from "../audio";
import { prefersReducedMotion } from "../shared";
import "./music.css";

// C major pentatonic with the major seventh added, over two octaves, so any
// run of hovers lands on something consonant
const SCALE = [60, 62, 64, 67, 69, 71, 72, 74, 76, 79, 81, 83];
const GLYPHS = ["♪", "♫", "♩", "♬"];

const TARGETS = [
  "a",
  "button",
  "h1",
  "h2",
  "h3",
  "#recent-work .group",
  '[data-section="experience"] .divide-y > div',
].join(", ");

const freq = (midi) => 440 * 2 ** ((midi - 69) / 12);

// Rows further down the page sit higher up the scale, so moving down the
// page plays a rising line. Headings drop an octave.
function noteFor(el) {
  const rect = el.getBoundingClientRect();
  const step = Math.floor((rect.top + window.scrollY) / 72);
  const midi = SCALE[((step % SCALE.length) + SCALE.length) % SCALE.length];
  return /^H[12]$/.test(el.tagName) ? midi - 12 : midi;
}

export default function MusicLayer() {
  const layerRef = useRef(null);

  useEffect(() => {
    [60, 64, 67, 71, 74].forEach((midi, i) => playNote(freq(midi), { velocity: 0.55, delay: i * 0.07 }));

    const layer = layerRef.current;
    let current = null;
    let lastNote = 0;

    function float(x, y) {
      const glyph = document.createElement("span");
      glyph.className = "mu-glyph";
      glyph.textContent = GLYPHS[Math.floor(Math.random() * GLYPHS.length)];
      glyph.style.left = `${x}px`;
      glyph.style.top = `${y}px`;
      glyph.style.setProperty("--dx", `${(Math.random() - 0.5) * 28}px`);
      glyph.style.setProperty("--rot", `${(Math.random() - 0.5) * 30}deg`);
      glyph.addEventListener("animationend", () => glyph.remove());
      layer.appendChild(glyph);
      if (layer.childElementCount > 24) layer.firstChild.remove();
    }

    function onPointerOver(e) {
      if (e.pointerType === "touch" || !(e.target instanceof Element)) return;
      const target = e.target.closest(TARGETS);
      if (!target || target === current || target.closest("[data-lens-ui]")) return;
      current = target;
      const now = performance.now();
      if (now - lastNote < 55) return;
      lastNote = now;
      playNote(freq(noteFor(target)), { velocity: 0.7 });
      float(e.clientX, e.clientY - 6);
    }

    function onPointerOut(e) {
      if (current && !current.contains(e.relatedTarget)) current = null;
    }

    function onPointerDown(e) {
      if (!(e.target instanceof Element)) return;
      const target = e.target.closest(TARGETS);
      if (!target || target.closest("[data-lens-ui]")) return;
      const midi = noteFor(target);
      playNote(freq(midi), { velocity: 0.9 });
      playNote(freq(midi + 7), { velocity: 0.5, delay: 0.06 });
      float(e.clientX - 8, e.clientY - 6);
      if (!prefersReducedMotion()) float(e.clientX + 10, e.clientY - 2);
    }

    document.addEventListener("pointerover", onPointerOver);
    document.addEventListener("pointerout", onPointerOut);
    document.addEventListener("pointerdown", onPointerDown);
    return () => {
      document.removeEventListener("pointerover", onPointerOver);
      document.removeEventListener("pointerout", onPointerOut);
      document.removeEventListener("pointerdown", onPointerDown);
    };
  }, []);

  return createPortal(<div ref={layerRef} className="mu-layer" aria-hidden="true" />, document.body);
}
