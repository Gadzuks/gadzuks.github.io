import { useRef, useState } from "react";
import CompanyLogo from "./CompanyLogo";
import WorkDialog from "./WorkDialog";
import { RECENT_WORK } from "./recentWork";

/**
 * The Recent Work section: one compact row per project, each a button that
 * opens its videos in a dialog. The row peeks at the films with their poster
 * thumbnails, fanned like the hero photos, so it reads as "videos inside".
 */
export default function RecentWork() {
  const [openWork, setOpenWork] = useState(null);
  const opener = useRef(null);
  const projects = RECENT_WORK.filter((work) => !work.hidden);

  return (
    <section id="recent-work" aria-labelledby="recent-work-heading" className="px-6 md:px-16 lg:px-24 max-w-6xl mx-auto pt-32 scroll-mt-8">
      <h2 id="recent-work-heading" data-build="box" className="text-sm font-semibold tracking-widest text-gray-900 border-b border-gray-900 inline-block pb-1 mb-20">
        RECENT WORK
      </h2>

      <div className="space-y-16 md:space-y-20">
        {projects.map((work) => (
          <WorkRow
            key={work.title}
            work={work}
            onOpen={(e) => {
              opener.current = e.currentTarget;
              setOpenWork(work);
            }}
          />
        ))}
      </div>

      <WorkDialog work={openWork} opener={opener} onClose={() => setOpenWork(null)} />
    </section>
  );
}

function WorkRow({ work, onOpen }) {
  const count = work.videos.length;
  return (
    <div>
      <p data-build="stamp" className="text-sm text-gray-400 mb-3 w-fit">
        <CompanyLogo logo={work.logo} />
        {work.company}
      </p>
      <h3 data-build="type" className={`text-[22px] md:text-2xl lg:text-[28px] leading-tight font-bold text-balance ${work.intro ? "mb-3" : ""}`}>
        <button
          type="button"
          onClick={onOpen}
          aria-haspopup="dialog"
          className="group inline-flex flex-wrap items-center gap-x-5 gap-y-3 text-left cursor-pointer rounded-md outline-none focus-visible:ring-2 focus-visible:ring-gray-900 focus-visible:ring-offset-4 focus-visible:ring-offset-white"
        >
          <span className="transition-colors duration-200 group-hover:text-gray-500">{work.title}</span>
          <VideoPeek videos={work.videos} label={`${count} video${count === 1 ? "" : "s"}`} />
        </button>
      </h3>
      {work.intro && (
        <div className="space-y-4 text-gray-500 leading-relaxed text-pretty md:text-sm xl:text-base">
          {[work.intro].flat().map((paragraph) => (
            <p key={paragraph} data-build="box" className="whitespace-pre-wrap">{paragraph}</p>
          ))}
        </div>
      )}
    </div>
  );
}

// Up to three poster thumbnails, overlapped and tilted, that fan out on hover,
// with a small play badge and the video count
function VideoPeek({ videos, label }) {
  const thumbs = videos.slice(0, 3);
  const tilt = [-6, 5, -2];
  return (
    <span data-build="stamp" className="inline-flex items-center gap-2.5 align-middle text-sm font-normal leading-none text-gray-400 transition-colors duration-200 group-hover:text-gray-600">
      <span className="relative block h-9" style={{ width: 52 + (thumbs.length - 1) * 14 }} aria-hidden="true">
        {thumbs.map((video, i) => (
          <img
            key={video.thumb}
            src={video.thumb}
            alt=""
            loading="lazy"
            decoding="async"
            draggable={false}
            className="absolute top-1/2 h-[29px] w-[52px] rounded-[5px] object-cover shadow-sm ring-1 ring-black/15 transition-transform duration-300 ease-out [transform:translateY(-50%)_rotate(var(--tilt))] group-hover:[transform:translate(var(--spread),-50%)_rotate(calc(var(--tilt)*1.6))]"
            style={{
              left: i * 14,
              zIndex: i,
              "--tilt": `${tilt[i]}deg`,
              "--spread": `${(i - (thumbs.length - 1) / 2) * 6}px`,
            }}
          />
        ))}
        <span className="absolute left-1/2 top-1/2 z-10 flex h-5 w-5 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-white/95 text-gray-900 shadow ring-1 ring-black/5 transition-transform duration-300 ease-out group-hover:scale-110">
          <svg viewBox="0 0 16 16" className="ml-px h-2.5 w-2.5" fill="currentColor">
            <path d="M4.5 2.9v10.2a.9.9 0 0 0 1.37.77l8.1-5.1a.9.9 0 0 0 0-1.54l-8.1-5.1A.9.9 0 0 0 4.5 2.9Z" />
          </svg>
        </span>
      </span>
      <span className="sr-only">, </span>
      {label}
    </span>
  );
}
