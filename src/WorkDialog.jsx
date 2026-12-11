import { useEffect, useRef, useState } from "react";
import CompanyLogo from "./CompanyLogo";
import Film from "./Film";

const CLOSE_MS = 160;

/**
 * A Recent Work project's videos, in a modal dialog. It uses the native
 * <dialog> with showModal(), which keeps focus inside, makes the page behind it
 * inert and closes on Escape. On top of that it closes on a backdrop click,
 * locks page scroll while open and returns focus to `opener` (a ref to the
 * button that opened it).
 * The films only mount while it's open, so nothing downloads before then and
 * closing stops and resets them.
 */
export default function WorkDialog({ work, opener, onClose }) {
  const ref = useRef(null);
  const [closing, setClosing] = useState(false);
  const open = Boolean(work);
  const [shown, setShown] = useState(work);
  if (work && work !== shown) setShown(work);

  useEffect(() => {
    const dialog = ref.current;
    if (!open || !dialog) return;
    const returnTo = opener?.current ?? document.activeElement;
    const root = document.documentElement;
    const { overflow, paddingRight } = root.style;
    // Keep the layout from shifting when the scrollbar goes away
    const scrollbar = window.innerWidth - root.clientWidth;
    root.style.overflow = "hidden";
    if (scrollbar) root.style.paddingRight = `${scrollbar}px`;
    dialog.showModal();
    return () => {
      if (dialog.open) dialog.close();
      root.style.overflow = overflow;
      root.style.paddingRight = paddingRight;
      if (returnTo instanceof HTMLElement) returnTo.focus({ preventScroll: true });
    };
  }, [open]);

  function requestClose() {
    if (closing) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      onClose();
      return;
    }
    setClosing(true);
    setTimeout(() => {
      setClosing(false);
      onClose();
    }, CLOSE_MS);
  }

  if (!shown) return null;
  const { company, logo, title, intro, videos } = shown;

  return (
    <dialog
      ref={ref}
      aria-labelledby="work-dialog-title"
      data-closing={closing || undefined}
      onCancel={(e) => {
        e.preventDefault();
        requestClose();
      }}
      // The page behind a modal dialog is inert, but Tab can still leave for
      // the browser's own UI; loop it between the dialog's first and last stops
      onKeyDown={(e) => {
        if (e.key !== "Tab") return;
        const stops = [...e.currentTarget.querySelectorAll("a[href], button:not([disabled]), video[controls], [tabindex]:not([tabindex='-1'])")];
        const first = stops[0];
        const last = stops[stops.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }}
      // A click on the dialog element itself, outside its panel, is the backdrop
      onClick={(e) => {
        if (e.target === e.currentTarget) requestClose();
      }}
      className="work-dialog m-auto w-[min(72rem,calc(100%-2rem))] max-w-none max-h-[calc(100dvh-2rem)] overflow-y-auto overscroll-contain rounded-2xl bg-white p-0 text-gray-900 shadow-2xl ring-1 ring-black/5"
    >
      {open && (
        <div className="px-6 pb-10 pt-6 md:px-10 md:pb-12 md:pt-8">
          <div className="flex items-start justify-between gap-6">
            <div>
              <p className="text-sm text-gray-400 mb-2 w-fit">
                <CompanyLogo logo={logo} />
                {company}
              </p>
              <h2 id="work-dialog-title" className="text-[22px] md:text-2xl lg:text-[28px] leading-tight font-bold text-balance">
                {title}
              </h2>
            </div>
            <button
              type="button"
              autoFocus
              onClick={requestClose}
              aria-label="Close"
              className="-mr-2 -mt-1 shrink-0 flex h-10 w-10 items-center justify-center rounded-full text-gray-500 transition-colors hover:bg-gray-100 hover:text-gray-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gray-900"
            >
              <svg viewBox="0 0 16 16" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" aria-hidden="true">
                <path d="M3.5 3.5l9 9M12.5 3.5l-9 9" />
              </svg>
            </button>
          </div>

          {intro && (
            <div className="mt-3 max-w-[72ch] space-y-4 text-gray-500 leading-relaxed text-pretty md:text-sm xl:text-base">
              {[intro].flat().map((paragraph) => (
                <p key={paragraph} className="whitespace-pre-wrap">{paragraph}</p>
              ))}
            </div>
          )}

          {/* Each card spans three rows of the grid (title, film, caption) as a
              subgrid, so cards side by side line up their films and captions
              even when one title wraps to more lines */}
          <div className="mt-8 md:mt-10 grid grid-cols-1 md:grid-cols-2 gap-x-10 lg:gap-x-12 -mb-12">
            {videos.map((video) => (
              <article key={video.poster} className="min-w-0 grid grid-rows-subgrid row-span-3 content-start pb-12">
                {video.title && (
                  <h3 className="row-start-1 text-lg lg:text-xl font-semibold mb-4 text-balance">
                    {video.href ? (
                      <a href={video.href} className="hover:text-gray-500 transition-colors">{video.title}</a>
                    ) : (
                      video.title
                    )}
                  </h3>
                )}
                <div className="row-start-2">
                  <Film sources={video.sources} poster={video.poster} title={video.title ?? title} label={video.label} />
                </div>
                <div className="row-start-3 mt-5 space-y-4 text-gray-500 leading-relaxed text-pretty max-w-prose md:text-sm xl:text-base">
                  {[video.caption].flat().map((paragraph) => (
                    <p key={paragraph} className="whitespace-pre-wrap">{paragraph}</p>
                  ))}
                </div>
              </article>
            ))}
          </div>
        </div>
      )}
    </dialog>
  );
}
