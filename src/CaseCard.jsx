import { motion, useReducedMotion } from "motion/react";
import CompanyLogo from "./CompanyLogo";

const staggerDelay = 0.08;

function BrowserFrame({ children, className = "" }) {
  return (
    <div className={`relative rounded-lg bg-white shadow-sm ring-1 ring-black/10 overflow-hidden ${className}`}>
      <div className="flex items-center gap-1.5 px-3 py-2 bg-gray-100/80 border-b border-black/5">
        <span className="w-2.5 h-2.5 rounded-full bg-gray-300" />
        <span className="w-2.5 h-2.5 rounded-full bg-gray-300" />
        <span className="w-2.5 h-2.5 rounded-full bg-gray-300" />
      </div>
      {children}
    </div>
  );
}

function PlayBadge({ playing }) {
  return playing ? (
    <span className="absolute bottom-3 right-3 flex h-9 w-9 items-center justify-center rounded-full bg-white/90 text-gray-900 shadow-md opacity-0 transition-opacity duration-200 group-hover:opacity-100">
      <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="currentColor" aria-hidden="true">
        <rect x="3.5" y="2.5" width="3" height="11" rx="1" />
        <rect x="9.5" y="2.5" width="3" height="11" rx="1" />
      </svg>
    </span>
  ) : (
    <span className="absolute left-1/2 top-1/2 flex h-14 w-14 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-white/95 text-gray-900 shadow-lg ring-1 ring-black/5 transition-transform duration-200 group-hover:scale-105 md:h-16 md:w-16">
      <svg viewBox="0 0 16 16" className="ml-0.5 h-5 w-5 md:h-6 md:w-6" fill="currentColor" aria-hidden="true">
        <path d="M4.5 2.9v10.2a.9.9 0 0 0 1.37.77l8.1-5.1a.9.9 0 0 0 0-1.54l-8.1-5.1A.9.9 0 0 0 4.5 2.9Z" />
      </svg>
    </span>
  );
}

export function FeaturedCaseCard({ study, index, onOpen }) {
  const reducedMotion = useReducedMotion();
  const delay = index * staggerDelay;
  const clip = study.video?.clips?.[0];

  return (
    <motion.article
      data-build="box"
      className={`group relative col-span-full rounded-2xl ${study.tint} p-5 md:p-6 lg:p-8`}
      initial={reducedMotion ? {} : { opacity: 0, y: 24 }}
      whileInView={reducedMotion ? {} : { opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-50px" }}
      transition={{ duration: 0.5, delay, ease: [0.22, 1, 0.36, 1] }}
      whileHover={reducedMotion ? {} : { y: -4 }}
    >
      <div className="flex flex-col lg:flex-row lg:items-stretch gap-5 lg:gap-8">
        <div className="flex-1 min-w-0 flex flex-col">
          <p className="text-sm text-gray-500 mb-2 flex items-center gap-1 w-fit">
            <CompanyLogo logo={study.logo} />
            {study.company}
          </p>
          <h3 className="text-xl md:text-2xl lg:text-[26px] font-bold text-gray-900 mb-2 text-balance">
            <button
              type="button"
              onClick={onOpen}
              aria-haspopup="dialog"
              className="text-left cursor-pointer outline-none transition-colors duration-200 hover:text-gray-600 focus-visible:ring-2 focus-visible:ring-gray-900 focus-visible:ring-offset-2 rounded-sm"
            >
              {study.title}
              <span className="sr-only">, watch video</span>
            </button>
          </h3>
          <p className="text-gray-600 text-sm md:text-base leading-relaxed">{study.subtitle}</p>
        </div>

        {clip && (
          <button
            type="button"
            onClick={onOpen}
            aria-label={`Watch ${study.title}`}
            className="lg:w-[55%] xl:w-[58%] flex-shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gray-900 focus-visible:ring-offset-2 rounded-lg"
          >
            <BrowserFrame className="transition-shadow duration-300 group-hover:shadow-md">
              <div className="relative aspect-video overflow-hidden">
                <img
                  src={clip.poster}
                  alt=""
                  loading="lazy"
                  decoding="async"
                  draggable={false}
                  className="h-full w-full object-cover"
                />
                <div className="absolute inset-0 bg-black/5 transition-colors duration-200 group-hover:bg-black/0" />
                <PlayBadge playing={false} />
              </div>
            </BrowserFrame>
          </button>
        )}
      </div>
    </motion.article>
  );
}

export function StandardCaseCard({ study, index }) {
  const reducedMotion = useReducedMotion();
  const delay = index * staggerDelay;

  return (
    <motion.article
      data-build="box"
      className={`group relative rounded-2xl ${study.tint} p-5 md:p-6`}
      initial={reducedMotion ? {} : { opacity: 0, y: 24 }}
      whileInView={reducedMotion ? {} : { opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-50px" }}
      transition={{ duration: 0.5, delay, ease: [0.22, 1, 0.36, 1] }}
      whileHover={reducedMotion ? {} : { y: -4 }}
    >
      <a
        href={study.href}
        target="_blank"
        rel="noopener noreferrer"
        className="block outline-none focus-visible:ring-2 focus-visible:ring-gray-900 focus-visible:ring-offset-2 rounded-sm"
      >
        <p className="text-sm text-gray-500 mb-2 flex items-center gap-1 w-fit">
          <CompanyLogo logo={study.logo} />
          {study.company}
        </p>
        <h3 className="text-lg md:text-xl lg:text-[22px] font-bold text-gray-900 mb-2 text-balance group-hover:text-gray-600 transition-colors duration-200">
          {study.title}
          <span className="sr-only"> (opens in new tab)</span>
        </h3>
        <p className="text-gray-600 text-sm leading-relaxed">{study.subtitle}</p>
        <span className="mt-3 inline-flex items-center gap-1 text-sm font-medium text-gray-500 group-hover:text-gray-700 transition-colors duration-200">
          Read case study
          <svg className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M17 8l4 4m0 0l-4 4m4-4H3" />
          </svg>
        </span>
      </a>
    </motion.article>
  );
}
