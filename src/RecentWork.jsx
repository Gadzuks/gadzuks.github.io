import { useRef, useState } from "react";
import CompanyLogo from "./CompanyLogo";
import WorkDialog from "./WorkDialog";
import { RECENT_WORK } from "./recentWork";

/**
 * The Recent Work section: one compact row per project, each opening its
 * videos in a dialog. Small frames of the films under each intro show there
 * are videos inside.
 */
export default function RecentWork() {
  const [openWork, setOpenWork] = useState(null);
  const opener = useRef(null);
  const projects = RECENT_WORK.filter((work) => !work.hidden);

  return (
    <section id="recent-work" data-section="recent-work" aria-labelledby="recent-work-heading" className="px-6 md:px-16 lg:px-24 max-w-6xl mx-auto pt-32 scroll-mt-8">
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

// The whole row opens the dialog. The one real control is the button in the
// heading (so the heading stays a heading and the button is named by the
// title); its ::after stretches over the row, making everything clickable
// without nesting interactive elements.
function WorkRow({ work, onOpen }) {
  const count = work.videos.length;
  return (
    <div className="group relative">
      <p data-build="stamp" className="text-sm text-gray-400 mb-3 w-fit">
        <CompanyLogo logo={work.logo} />
        {work.company}
      </p>
      <h3 data-build="type" className="text-[22px] md:text-2xl lg:text-[28px] leading-tight font-bold text-balance mb-3">
        <button
          type="button"
          onClick={onOpen}
          aria-haspopup="dialog"
          className="text-left cursor-pointer outline-none transition-colors duration-200 group-hover:text-gray-500 after:absolute after:z-10 after:-inset-3 md:after:-inset-4 after:rounded-2xl after:content-[''] focus-visible:after:ring-2 focus-visible:after:ring-gray-900"
        >
          {work.title}
          <span className="sr-only">{`, watch ${count} video${count === 1 ? "" : "s"}`}</span>
        </button>
      </h3>
      {work.intro && (
        <div className="space-y-4 text-gray-500 leading-relaxed text-base">
          {[work.intro].flat().map((paragraph) => (
            <p key={paragraph} data-build="box" className="whitespace-pre-wrap">{paragraph}</p>
          ))}
        </div>
      )}
      <VideoThumbs videos={work.videos} />
    </div>
  );
}

// The project's films as small frames under the intro, each with a play
// badge. Decorative: the heading's button carries the name.
function VideoThumbs({ videos }) {
  return (
    <div data-build="stamp" aria-hidden="true" className="mt-5 flex w-fit flex-wrap gap-3">
      {videos.map((video) => (
        <span
          key={video.thumb}
          className="relative block w-28 md:w-32 aspect-video overflow-hidden rounded-lg bg-gray-100 ring-1 ring-black/10 shadow-sm transition-[translate,box-shadow] duration-300 ease-out group-hover:-translate-y-0.5 group-hover:shadow-md"
        >
          <img src={video.thumb} alt="" loading="lazy" decoding="async" draggable={false} className="h-full w-full object-cover" />
          <span className="absolute inset-0 bg-black/[0.04] transition-colors duration-300 group-hover:bg-black/0" />
          <span className="absolute left-1/2 top-1/2 flex h-7 w-7 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-white/95 text-gray-900 shadow ring-1 ring-black/5 transition-[scale] duration-300 ease-out group-hover:scale-110">
            <svg viewBox="0 0 16 16" className="ml-0.5 h-3 w-3" fill="currentColor">
              <path d="M4.5 2.9v10.2a.9.9 0 0 0 1.37.77l8.1-5.1a.9.9 0 0 0 0-1.54l-8.1-5.1A.9.9 0 0 0 4.5 2.9Z" />
            </svg>
          </span>
        </span>
      ))}
    </div>
  );
}
