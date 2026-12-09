import { useEffect, useRef, useState } from "react";

const reducedMotionQuery = "(prefers-reduced-motion: reduce)";
const prefersReducedMotion = () => typeof window !== "undefined" && window.matchMedia(reducedMotionQuery).matches;
const canObserve = typeof window !== "undefined" && "IntersectionObserver" in window;

/**
 * A silent product film and its caption. It plays muted and inline on a loop
 * while it is on screen and pauses when scrolled away, so several films on one
 * page only download and decode when seen. With reduced motion it waits on its
 * poster with controls to play it. The 16:9 box is reserved up front, so
 * nothing shifts as it loads. `sources` are tried in order, so list webm
 * before mp4.
 */
export default function Film({ sources, poster, label, caption, className = "" }) {
  const ref = useRef(null);
  const [reduced, setReduced] = useState(prefersReducedMotion);

  useEffect(() => {
    const query = window.matchMedia(reducedMotionQuery);
    const update = () => setReduced(query.matches);
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    const video = ref.current;
    if (!video) return;
    // iOS only autoplays inline video that is muted as a property, not just
    // as React's prop
    video.muted = true;
    video.defaultMuted = true;
    if (reduced) {
      video.pause();
      return;
    }
    if (!canObserve) {
      video.play().catch(() => {});
      return;
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) video.play().catch(() => {});
        else video.pause();
      },
      { threshold: 0.25 }
    );
    observer.observe(video);
    return () => observer.disconnect();
  }, [reduced]);

  return (
    <figure className={className}>
      <div className="relative aspect-video w-full overflow-hidden rounded-xl bg-gray-100 ring-1 ring-black/5">
        <video
          ref={ref}
          className="absolute inset-0 h-full w-full"
          width={1920}
          height={1080}
          poster={poster}
          autoPlay={!reduced && !canObserve}
          controls={reduced}
          muted
          loop
          playsInline
          preload="metadata"
          aria-label={label}
        >
          {sources.map(({ src, type }) => (
            <source key={src} src={src} type={type} />
          ))}
        </video>
      </div>
      {caption && <figcaption className="mt-4 max-w-2xl text-sm text-gray-500 leading-relaxed">{caption}</figcaption>}
    </figure>
  );
}
