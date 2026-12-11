import { useRef, useState } from "react";
import { DEFAULT_LENS, LENSES } from "./registry";
import { LENS_ICONS } from "./icons";
import { preloadLens } from "./useLens";
import { primeLensAudio } from "./audio";

// A quiet pill of toggle buttons. Pressing the active lens turns it off.
// One tab stop for the group; arrow keys, Home and End move between buttons.
export default function LensSwitcher({ lens, onChange }) {
  const buttons = useRef([]);
  const [focusIndex, setFocusIndex] = useState(0);
  const active = LENSES.find((l) => l.id === lens) ?? LENSES[0];

  function choose(id) {
    primeLensAudio();
    onChange(id === lens ? DEFAULT_LENS : id);
  }

  function onKeyDown(e) {
    const last = LENSES.length - 1;
    const next = {
      ArrowRight: focusIndex === last ? 0 : focusIndex + 1,
      ArrowDown: focusIndex === last ? 0 : focusIndex + 1,
      ArrowLeft: focusIndex === 0 ? last : focusIndex - 1,
      ArrowUp: focusIndex === 0 ? last : focusIndex - 1,
      Home: 0,
      End: last,
    }[e.key];
    if (next === undefined) return;
    e.preventDefault();
    setFocusIndex(next);
    buttons.current[next]?.focus();
  }

  return (
    <>
      <div
        role="toolbar"
        aria-label="Site lens"
        data-lens-ui
        onKeyDown={onKeyDown}
        className="lens-switcher fixed bottom-4 left-1/2 z-[60] flex -translate-x-1/2 items-center gap-0.5 rounded-full bg-white/85 p-1 text-gray-400 shadow-[0_1px_2px_rgb(0_0_0/0.05),0_6px_20px_-4px_rgb(0_0_0/0.12)] ring-1 ring-black/10 backdrop-blur-md md:bottom-5 md:left-auto md:right-5 md:translate-x-0 dark:ring-white/10"
      >
        {LENSES.map((item, i) => {
          const Icon = LENS_ICONS[item.id];
          const pressed = item.id === lens;
          const tip = item.hint ? `${item.label} · ${item.hint}` : item.label;
          return (
            <button
              key={item.id}
              ref={(el) => (buttons.current[i] = el)}
              type="button"
              aria-label={item.hint ? `${item.label} lens (${item.hint})` : item.id === DEFAULT_LENS ? "Default, no lens" : `${item.label} lens`}
              aria-pressed={pressed}
              tabIndex={i === focusIndex ? 0 : -1}
              onFocus={() => setFocusIndex(i)}
              onPointerEnter={() => preloadLens(item.id)}
              onClick={() => choose(item.id)}
              className="group relative grid size-8 cursor-pointer place-items-center rounded-full outline-none transition-colors duration-150 hover:text-gray-800 focus-visible:ring-2 focus-visible:ring-gray-900 aria-pressed:bg-gray-900 aria-pressed:text-white"
            >
              <span className="block size-4" aria-hidden="true">
                <Icon />
              </span>
              <span
                aria-hidden="true"
                className="pointer-events-none absolute bottom-full right-0 mb-2.5 whitespace-nowrap rounded-md bg-gray-900 px-2 py-1 text-xs font-medium text-white opacity-0 shadow-sm transition-opacity duration-150 group-hover:opacity-100 group-focus-visible:opacity-100 max-md:hidden"
              >
                {pressed && item.id !== DEFAULT_LENS ? `${tip} · click or Esc to exit` : tip}
              </span>
            </button>
          );
        })}
      </div>
      <p className="sr-only" aria-live="polite">
        {lens === DEFAULT_LENS ? "" : `${active.label} lens on. Press Escape to turn it off.`}
      </p>
    </>
  );
}
