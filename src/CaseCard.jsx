import { motion, useReducedMotion } from "motion/react";
import CompanyLogo from "./CompanyLogo";
import DotGrid from "./DotGrid";

const staggerDelay = 0.08;

function ArrowIcon({ className = "" }) {
  return (
    <svg className={className} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round">
      <path d="M6 12l4-4-4-4" />
    </svg>
  );
}

function MediaClip({ src, alt = "", className = "" }) {
  return (
    <div className={`relative aspect-video overflow-hidden rounded-xl bg-gray-100 ring-1 ring-black/5 dark:bg-gray-50 dark:ring-white/[0.06] ${className}`}>
      <img
        src={src}
        alt={alt}
        loading="lazy"
        decoding="async"
        draggable={false}
        className="h-full w-full object-cover"
      />
    </div>
  );
}

export function FeaturedCaseCard({ study, index, onOpen }) {
  const reducedMotion = useReducedMotion();
  const delay = index * staggerDelay;
  const hasMultipleThumbnails = study.thumbnails && study.thumbnails.length > 1;

  return (
    <motion.article
      data-build="box"
      className="group relative -mx-6 px-6 py-6 rounded-2xl"
      initial={reducedMotion ? {} : { opacity: 0, y: 16 }}
      whileInView={reducedMotion ? {} : { opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-60px" }}
      transition={{ duration: 0.4, delay, ease: [0.25, 0.1, 0.25, 1] }}
    >
      <DotGrid />
      <button
        type="button"
        onClick={onOpen}
        className="relative w-full text-left outline-none focus-visible:ring-2 focus-visible:ring-gray-900 focus-visible:ring-offset-4 rounded-xl"
        aria-label={`${study.title}, view case study`}
      >
        <p className="text-sm text-gray-400 mb-2 flex items-center gap-1">
          <CompanyLogo logo={study.logo} />
          {study.company}
        </p>
        <h3 className="text-[22px] md:text-2xl lg:text-[28px] leading-tight font-bold text-gray-900 dark:text-gray-100 mb-2 text-balance group-hover:text-gray-500 transition-colors duration-200">
          {study.title}
        </h3>
        <p className="text-gray-500 leading-relaxed text-base mb-6 max-w-xl">{study.subtitle}</p>
        
        {hasMultipleThumbnails ? (
          <div className="grid grid-cols-2 gap-3 md:gap-4">
            {study.thumbnails.map((thumb, i) => (
              <motion.div
                key={thumb}
                className="transition-transform duration-300 ease-out group-hover:scale-[1.01]"
                style={{ transitionDelay: `${i * 50}ms` }}
              >
                <MediaClip src={thumb} />
              </motion.div>
            ))}
          </div>
        ) : (
          <motion.div className="transition-transform duration-300 ease-out group-hover:scale-[1.01]">
            <MediaClip src={study.thumbnails?.[0]} />
          </motion.div>
        )}
        
        <span className="mt-4 inline-flex items-center gap-1 text-sm text-gray-400 transition-colors duration-200 group-hover:text-gray-600">
          View case study
          <ArrowIcon className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-0.5" />
        </span>
      </button>
    </motion.article>
  );
}

export function StandardCaseCard({ study, index }) {
  const reducedMotion = useReducedMotion();
  const delay = index * staggerDelay;

  return (
    <motion.article
      data-build="box"
      className="group relative"
      initial={reducedMotion ? {} : { opacity: 0, y: 16 }}
      whileInView={reducedMotion ? {} : { opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-60px" }}
      transition={{ duration: 0.4, delay, ease: [0.25, 0.1, 0.25, 1] }}
    >
      <a
        href={study.href}
        target="_blank"
        rel="noopener noreferrer"
        className="block outline-none focus-visible:ring-2 focus-visible:ring-gray-900 focus-visible:ring-offset-4 rounded-sm"
      >
        <p className="text-sm text-gray-400 mb-2 flex items-center gap-1">
          <CompanyLogo logo={study.logo} />
          {study.company}
        </p>
        <h3 className="text-[22px] md:text-2xl lg:text-[28px] leading-tight font-bold text-gray-900 mb-2 text-balance group-hover:text-gray-500 transition-colors duration-200">
          {study.title}
        </h3>
        <p className="text-gray-500 leading-relaxed text-base">{study.subtitle}</p>
      </a>
    </motion.article>
  );
}
