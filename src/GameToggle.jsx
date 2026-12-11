import { lazy, Suspense, useState } from "react";

const loadGame = () => import("./game/ColonyGame");
const ColonyGame = lazy(loadGame);

// A quiet corner button that opens the colony defense game. The game's code,
// styles and fonts load only when it's opened (or hovered, to get a head start).
export default function GameToggle() {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        onPointerEnter={loadGame}
        onFocus={loadGame}
        aria-label="Play Colony Defense, a small zombie-defense strategy game"
        aria-haspopup="dialog"
        className="group fixed right-4 bottom-4 z-[60] grid size-10 cursor-pointer place-items-center rounded-full bg-white/85 text-gray-400 shadow-[0_1px_2px_rgb(0_0_0/0.05),0_6px_20px_-4px_rgb(0_0_0/0.12)] ring-1 ring-black/10 backdrop-blur-md transition-colors duration-150 outline-none hover:text-gray-900 focus-visible:ring-2 focus-visible:ring-gray-900 md:right-5 md:bottom-5 dark:ring-white/10"
      >
        <svg viewBox="0 0 16 16" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" aria-hidden="true">
          <path d="M2.5 14V6.5h2v1.5h1.5V6.5h2v1.5h1.5V6.5h2v1.5H13V6.5h.5V14Z" />
          <path d="M6.75 14v-2.5a1.25 1.25 0 0 1 2.5 0V14" />
        </svg>
        <span
          aria-hidden="true"
          className="pointer-events-none absolute right-0 bottom-full mb-2.5 rounded-md bg-gray-900 px-2 py-1 text-xs font-medium whitespace-nowrap text-white opacity-0 shadow-sm transition-opacity duration-150 group-hover:opacity-100 group-focus-visible:opacity-100 max-md:hidden"
        >
          Defend the colony
        </span>
      </button>
      {open && (
        <Suspense fallback={null}>
          <ColonyGame onExit={() => setOpen(false)} />
        </Suspense>
      )}
    </>
  );
}
