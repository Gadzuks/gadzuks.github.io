import { motion, useReducedMotion } from "motion/react";
import CompanyLogo from "./CompanyLogo";
import CardGlow from "./CardGlow";

const staggerDelay = 0.1;

function ArrowIcon({ className = "" }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      <path d="M7 17L17 7M17 7H7M17 7V17" />
    </svg>
  );
}

function ScreenFrame({ children, className = "", style = {} }) {
  return (
    <div className={`relative rounded-xl bg-white dark:bg-[#1c1c1b] shadow-xl shadow-black/10 dark:shadow-black/40 ring-1 ring-black/[0.06] dark:ring-white/[0.08] overflow-hidden ${className}`} style={style}>
      <div className="flex items-center gap-1.5 px-3 py-2.5 bg-gradient-to-b from-gray-50 to-gray-100/90 dark:from-[#2a2a28] dark:to-[#232322] border-b border-black/[0.06] dark:border-white/[0.06]">
        <span className="w-2.5 h-2.5 rounded-full bg-[#FF5F57] shadow-sm" />
        <span className="w-2.5 h-2.5 rounded-full bg-[#FFBD2E] shadow-sm" />
        <span className="w-2.5 h-2.5 rounded-full bg-[#28C840] shadow-sm" />
      </div>
      {children}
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
      className={`group relative col-span-full rounded-3xl bg-gradient-to-br ${study.gradient} p-8 md:p-10 lg:p-12 overflow-hidden cursor-pointer shadow-sm hover:shadow-lg transition-shadow duration-500`}
      initial={reducedMotion ? {} : { opacity: 0, y: 32 }}
      whileInView={reducedMotion ? {} : { opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-80px" }}
      transition={{ duration: 0.6, delay, ease: [0.22, 1, 0.36, 1] }}
      whileHover={reducedMotion ? {} : { y: -4 }}
      onClick={onOpen}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onOpen(e); } }}
      aria-label={`${study.title}, view case study`}
    >
      <CardGlow accentColor={study.accentColor} />
      
      <div className="relative z-10 flex flex-col lg:flex-row lg:items-center gap-8 lg:gap-12">
        <div className="flex-shrink-0 lg:w-[38%] xl:w-[35%]">
          <p className="text-sm font-medium text-gray-500 mb-3 flex items-center gap-1.5 tracking-wide uppercase">
            <CompanyLogo logo={study.logo} />
            {study.company}
          </p>
          <h3 className="text-2xl md:text-3xl lg:text-[2.25rem] font-bold text-gray-900 mb-3 leading-tight tracking-tight text-balance">
            {study.title}
          </h3>
          <p className="text-gray-600 text-base md:text-lg leading-relaxed mb-6">{study.subtitle}</p>
          
          <span className="inline-flex items-center gap-2 text-sm font-semibold text-gray-700 opacity-0 translate-y-2 transition-all duration-300 group-hover:opacity-100 group-hover:translate-y-0">
            View case study
            <ArrowIcon className="w-4 h-4 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
          </span>
        </div>

        <div className="flex-1 min-w-0">
          {hasMultipleThumbnails ? (
            <div className="relative h-[280px] md:h-[320px] lg:h-[360px]">
              <motion.div
                className="absolute left-0 top-8 w-[55%] md:w-[52%] z-10"
                initial={reducedMotion ? {} : { x: -20, opacity: 0 }}
                whileInView={reducedMotion ? {} : { x: 0, opacity: 1 }}
                viewport={{ once: true }}
                transition={{ duration: 0.5, delay: delay + 0.2 }}
              >
                <ScreenFrame className="transition-transform duration-500 ease-out group-hover:scale-[1.02] group-hover:-translate-y-1 group-hover:shadow-xl">
                  <img
                    src={study.thumbnails[0]}
                    alt=""
                    loading="lazy"
                    decoding="async"
                    draggable={false}
                    className="w-full aspect-video object-cover"
                  />
                </ScreenFrame>
              </motion.div>
              <motion.div
                className="absolute right-0 top-0 w-[55%] md:w-[52%] z-20"
                initial={reducedMotion ? {} : { x: 20, opacity: 0 }}
                whileInView={reducedMotion ? {} : { x: 0, opacity: 1 }}
                viewport={{ once: true }}
                transition={{ duration: 0.5, delay: delay + 0.3 }}
              >
                <ScreenFrame className="transition-transform duration-500 ease-out group-hover:scale-[1.03] group-hover:-translate-y-2 group-hover:shadow-2xl">
                  <img
                    src={study.thumbnails[1]}
                    alt=""
                    loading="lazy"
                    decoding="async"
                    draggable={false}
                    className="w-full aspect-video object-cover"
                  />
                </ScreenFrame>
              </motion.div>
            </div>
          ) : (
            <motion.div
              initial={reducedMotion ? {} : { y: 20, opacity: 0 }}
              whileInView={reducedMotion ? {} : { y: 0, opacity: 1 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5, delay: delay + 0.2 }}
            >
              <ScreenFrame className="max-w-[90%] ml-auto transition-transform duration-500 ease-out group-hover:scale-[1.02] group-hover:-translate-y-2 group-hover:shadow-2xl">
                <img
                  src={study.thumbnails?.[0]}
                  alt=""
                  loading="lazy"
                  decoding="async"
                  draggable={false}
                  className="w-full aspect-video object-cover"
                />
              </ScreenFrame>
            </motion.div>
          )}
        </div>
      </div>

      <div className="absolute inset-0 rounded-3xl ring-1 ring-inset ring-black/[0.04] dark:ring-white/[0.06] pointer-events-none" />
    </motion.article>
  );
}

export function StandardCaseCard({ study, index }) {
  const reducedMotion = useReducedMotion();
  const delay = index * staggerDelay;

  return (
    <motion.article
      data-build="box"
      className={`group relative rounded-3xl bg-gradient-to-br ${study.gradient} p-8 md:p-10 overflow-hidden shadow-sm hover:shadow-lg transition-shadow duration-500`}
      initial={reducedMotion ? {} : { opacity: 0, y: 32 }}
      whileInView={reducedMotion ? {} : { opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-80px" }}
      transition={{ duration: 0.6, delay, ease: [0.22, 1, 0.36, 1] }}
      whileHover={reducedMotion ? {} : { y: -4 }}
    >
      <CardGlow accentColor={study.accentColor} />
      
      <a
        href={study.href}
        target="_blank"
        rel="noopener noreferrer"
        className="relative z-10 block outline-none focus-visible:ring-2 focus-visible:ring-gray-900 focus-visible:ring-offset-4 rounded-xl"
      >
        <p className="text-sm font-medium text-gray-500 mb-3 flex items-center gap-1.5 tracking-wide uppercase">
          <CompanyLogo logo={study.logo} />
          {study.company}
        </p>
        <h3 className="text-xl md:text-2xl lg:text-[1.75rem] font-bold text-gray-900 mb-3 leading-tight tracking-tight text-balance group-hover:text-gray-700 transition-colors duration-300">
          {study.title}
        </h3>
        <p className="text-gray-600 text-base leading-relaxed mb-6">{study.subtitle}</p>
        
        <span className="inline-flex items-center gap-2 text-sm font-semibold text-gray-700 transition-all duration-300 group-hover:gap-3">
          Read on Medium
          <ArrowIcon className="w-4 h-4 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
        </span>
      </a>

      <div className="absolute inset-0 rounded-3xl ring-1 ring-inset ring-black/[0.04] dark:ring-white/[0.06] pointer-events-none" />
    </motion.article>
  );
}
