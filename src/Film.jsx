import { useEffect, useRef, useState } from "react";

// The film playing right now, so starting another one pauses it
let current = null;

/**
 * A silent product film and its caption. It rests on its poster with a play
 * button and only loads once played; it then loops muted and inline. One
 * button covers the film and toggles play and pause, so clicking anywhere on
 * it works. Only one film plays at a time, and a film pauses when scrolled
 * out of view. The 16:9 box is reserved up front, so nothing shifts as it
 * loads. `sources` are tried in order, so list webm before mp4.
 */
export default function Film({ sources, poster, title, label, caption, className = "" }) {
  const ref = useRef(null);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    const video = ref.current;
    if (!video || !("IntersectionObserver" in window)) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) video.pause();
    });
    observer.observe(video);
    return () => {
      observer.disconnect();
      if (current === video) current = null;
    };
  }, []);

  function toggle() {
    const video = ref.current;
    if (!video.paused) {
      video.pause();
      return;
    }
    if (current && current !== video) current.pause();
    current = video;
    // iOS only plays inline video that is muted as a property, not just as
    // React's prop
    video.muted = true;
    video.play().catch(() => setPlaying(false));
  }

  return (
    <figure className={className}>
      <div className="group relative aspect-video w-full overflow-hidden rounded-xl bg-gray-100 ring-1 ring-black/5">
        <video
          ref={ref}
          className="absolute inset-0 h-full w-full"
          width={1920}
          height={1080}
          poster={poster}
          muted
          loop
          playsInline
          preload="none"
          aria-label={label}
          onPlay={() => setPlaying(true)}
          onPause={() => setPlaying(false)}
        >
          {sources.map(({ src, type }) => (
            <source key={src} src={src} type={type} />
          ))}
        </video>

        <button
          type="button"
          onClick={toggle}
          aria-label={`${playing ? "Pause" : "Play"} ${title}`}
          className={`absolute inset-0 flex cursor-pointer items-center justify-center rounded-xl outline-none transition-colors duration-200 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-gray-900 ${
            playing ? "bg-transparent" : "bg-black/5 hover:bg-black/10"
          }`}
        >
          {playing ? (
            <span className="absolute bottom-3 right-3 flex h-9 w-9 items-center justify-center rounded-full bg-white/90 text-gray-900 shadow-md opacity-0 transition-opacity duration-200 group-hover:opacity-100 group-focus-within:opacity-100">
              <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="currentColor" aria-hidden="true">
                <rect x="3.5" y="2.5" width="3" height="11" rx="1" />
                <rect x="9.5" y="2.5" width="3" height="11" rx="1" />
              </svg>
            </span>
          ) : (
            <span className="flex h-14 w-14 items-center justify-center rounded-full bg-white/95 text-gray-900 shadow-lg ring-1 ring-black/5 transition-transform duration-200 group-hover:scale-105 md:h-16 md:w-16">
              <svg viewBox="0 0 16 16" className="ml-0.5 h-5 w-5 md:h-6 md:w-6" fill="currentColor" aria-hidden="true">
                <path d="M4.5 2.9v10.2a.9.9 0 0 0 1.37.77l8.1-5.1a.9.9 0 0 0 0-1.54l-8.1-5.1A.9.9 0 0 0 4.5 2.9Z" />
              </svg>
            </span>
          )}
        </button>
      </div>
      {caption && <figcaption className="mt-4 max-w-2xl text-sm text-gray-500 leading-relaxed">{caption}</figcaption>}
    </figure>
  );
}
