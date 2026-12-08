import { useEffect, useRef, useState } from "react";
import { CASE_STUDIES, caseStudyPath, nextCaseStudy } from "./index";

// Building blocks shared by every case study page. A page is a
// <CaseStudyLayout> holding <Section>s, with an optional hero such as a
// product <Film>.

export function CaseStudyLayout({ slug, eyebrow, title, intro, facts, hero, children }) {
  const study = CASE_STUDIES.find((s) => s.slug === slug);
  const next = study && nextCaseStudy(study);

  useEffect(() => {
    document.title = `${title} · Joe DeMaria`;
    window.scrollTo(0, 0);
  }, [title]);

  return (
    <div className="min-h-screen bg-white text-gray-900 antialiased overflow-x-hidden">
      <header className="px-6 md:px-16 lg:px-24 max-w-6xl mx-auto pt-10 flex items-center justify-between">
        <a href="/" className="font-['Caveat'] text-3xl font-bold hover:text-gray-500 transition-colors">
          Joe DeMaria
        </a>
        <a href="/#work" className="text-sm text-gray-500 hover:text-gray-900 transition-colors">
          All case studies
        </a>
      </header>

      <main>
        <div className="px-6 md:px-16 lg:px-24 max-w-6xl mx-auto pt-24 md:pt-32">
          <div className="max-w-3xl">
            <p className="text-sm text-gray-400 mb-4">{eyebrow}</p>
            <h1 className="text-4xl md:text-6xl font-bold tracking-tight leading-[1.05]">{title}</h1>
            <p className="mt-6 text-lg md:text-xl text-gray-600 leading-relaxed">{intro}</p>
          </div>

          {facts && (
            <dl className="mt-12 grid grid-cols-2 md:grid-cols-4 gap-x-8 gap-y-6 border-t border-gray-200 pt-8 max-w-4xl">
              {facts.map(({ label, value }) => (
                <div key={label}>
                  <dt className="text-sm text-gray-400 mb-1">{label}</dt>
                  <dd className="text-sm text-gray-700 leading-relaxed">{value}</dd>
                </div>
              ))}
            </dl>
          )}
        </div>

        {hero && <div className="px-6 md:px-16 lg:px-24 max-w-6xl mx-auto mt-16 md:mt-20">{hero}</div>}

        <div className="px-6 md:px-16 lg:px-24 max-w-6xl mx-auto pb-32">{children}</div>
      </main>

      <footer className="border-t border-gray-200 px-6 md:px-16 lg:px-24 max-w-6xl mx-auto py-20 flex flex-col md:flex-row md:justify-between md:items-end gap-10">
        {next ? (
          <a href={caseStudyPath(next)} className="group block">
            <p className="text-sm text-gray-400 mb-2">Next case study</p>
            <p className="text-2xl md:text-3xl font-bold group-hover:text-gray-500 transition-colors">{next.title}</p>
          </a>
        ) : (
          <a href="/#work" className="group block">
            <p className="text-sm text-gray-400 mb-2">More work</p>
            <p className="text-2xl md:text-3xl font-bold group-hover:text-gray-500 transition-colors">All case studies</p>
          </a>
        )}
        <div className="md:text-right">
          <p className="text-4xl font-bold font-['Caveat']">Let's Connect!</p>
          <a href="mailto:jdemaria43@gmail.com" className="inline-block mt-1 text-lg font-semibold underline decoration-2 decoration-transparent hover:decoration-[#FFA745] transition-all duration-200">
            jdemaria43@gmail.com
          </a>
        </div>
      </footer>
    </div>
  );
}

export function Section({ title, children }) {
  return (
    <section className="mt-24 md:mt-32">
      <h2 className="text-sm font-semibold tracking-widest text-gray-900 border-b border-gray-900 inline-block pb-1 mb-10 uppercase">
        {title}
      </h2>
      {children}
    </section>
  );
}

/** Body copy at a readable measure. */
export function Prose({ children, className = "" }) {
  return (
    <div className={`max-w-2xl text-lg text-gray-600 leading-relaxed space-y-5 [&_strong]:text-gray-900 [&_strong]:font-semibold ${className}`}>
      {children}
    </div>
  );
}

/** A step in the story: when it happened, what changed, and an optional figure beside it. */
export function Chapter({ index, when, title, children, figure }) {
  return (
    <div className="py-12 first:pt-0 border-b border-gray-200 last:border-0">
      <p className="text-sm text-gray-400 mb-2 tabular-nums">
        {String(index).padStart(2, "0")} <span className="mx-1">·</span> {when}
      </p>
      <h3 className="text-2xl md:text-3xl font-bold mb-5">{title}</h3>
      <Prose>{children}</Prose>
      {figure && <div className="mt-10">{figure}</div>}
    </div>
  );
}

const reducedMotionQuery = "(prefers-reduced-motion: reduce)";
const prefersReducedMotion = () => typeof window !== "undefined" && window.matchMedia(reducedMotionQuery).matches;

/**
 * A silent product film and its caption. It autoplays muted and inline on a
 * loop; with reduced motion it waits on its poster with controls to play it.
 * The 16:9 box is reserved up front, so nothing shifts as it loads.
 * `sources` are tried in order, so list webm before mp4.
 */
export function Film({ sources, poster, label, caption, className = "" }) {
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
    if (reduced) video.pause();
    else video.play().catch(() => {});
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
          autoPlay={!reduced}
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

/** A visible note for Joe where the draft left something unconfirmed. */
export function Todo({ children }) {
  return (
    <span className="inline-block align-baseline rounded-md border border-dashed border-amber-400 bg-amber-50 px-2 py-0.5 text-sm text-amber-800 leading-snug">
      TODO for Joe: {children}
    </span>
  );
}

/** A numbered list of short decisions. */
export function Decisions({ items }) {
  return (
    <ol className="max-w-3xl divide-y divide-gray-200 border-y border-gray-200">
      {items.map(({ title, body }, i) => (
        <li key={title} className="py-6 grid grid-cols-[2.5rem_1fr] gap-x-4">
          <span className="text-sm text-gray-400 tabular-nums pt-1">{String(i + 1).padStart(2, "0")}</span>
          <div>
            <p className="text-lg font-semibold text-gray-900">{title}</p>
            <p className="mt-1 text-gray-600 leading-relaxed">{body}</p>
          </div>
        </li>
      ))}
    </ol>
  );
}

/** A plain bulleted list in body style. */
export function List({ items }) {
  return (
    <ul className="max-w-2xl space-y-3 text-lg text-gray-600 leading-relaxed">
      {items.map((item, i) => (
        <li key={i} className="pl-5 relative before:content-[''] before:absolute before:left-0 before:top-[0.7em] before:w-1.5 before:h-1.5 before:rounded-full before:bg-gray-300">
          {item}
        </li>
      ))}
    </ul>
  );
}
