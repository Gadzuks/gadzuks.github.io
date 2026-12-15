import { useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import CompanyLogo from "./CompanyLogo";
import DotGrid from "./DotGrid";

const staggerDelay = 0.06;

function formatDuration(seconds) {
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${secs.toString().padStart(2, "0")}`;
}

function PlayIcon({ className = "" }) {
  return (
    <svg className={className} viewBox="0 0 12 12" fill="currentColor">
      <path d="M3 2.5v7l6-3.5-6-3.5z" />
    </svg>
  );
}

function ArrowIcon({ className = "" }) {
  return (
    <svg className={className} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      <path d="M6 12l4-4-4-4" />
    </svg>
  );
}

function VideoBadge({ duration, isHovered, size = "default" }) {
  const reducedMotion = useReducedMotion();
  const isTiny = size === "tiny";
  const isSmall = size === "small" || isTiny;
  
  return (
    <div 
      className={`absolute z-10 flex items-center rounded-full backdrop-blur-md text-white font-medium transition-all duration-200
        ${isTiny 
          ? 'bottom-1.5 left-1.5 gap-0.5 px-1.5 py-0.5 text-[9px]' 
          : isSmall 
            ? 'bottom-2.5 left-2.5 gap-1 px-2 py-1 text-[11px]' 
            : 'bottom-3 left-3 gap-1.5 px-2 py-1 text-xs'}
        ${isHovered && !reducedMotion ? 'bg-black/60' : 'bg-black/40'}`}
    >
      <PlayIcon 
        className={`transition-transform duration-200 
          ${isTiny ? 'w-2 h-2' : isSmall ? 'w-2.5 h-2.5' : 'w-3 h-3'} 
          ${isHovered && !reducedMotion ? 'scale-110' : ''}`} 
      />
      <span>{formatDuration(duration)}</span>
    </div>
  );
}

function VideoThumbnail({ poster, duration, isHovered, badgeSize = "default", mobileBadgeSize, className = "" }) {
  return (
    <div className={`relative aspect-video overflow-hidden after:pointer-events-none after:absolute after:inset-0 after:rounded-[inherit] after:ring-1 after:ring-inset after:ring-black/10 dark:after:ring-white/[0.07] ${className}`}>
      <img
        src={poster}
        alt=""
        loading="lazy"
        decoding="async"
        draggable={false}
        className="h-full w-full object-cover"
      />
      {mobileBadgeSize ? (
        <>
          <div className="z-10 sm:hidden">
            <VideoBadge duration={duration} isHovered={isHovered} size={mobileBadgeSize} />
          </div>
          <div className="z-10 hidden sm:block">
            <VideoBadge duration={duration} isHovered={isHovered} size={badgeSize} />
          </div>
        </>
      ) : (
        <div className="z-10">
          <VideoBadge duration={duration} isHovered={isHovered} size={badgeSize} />
        </div>
      )}
    </div>
  );
}

function StaticThumbnail({ src, className = "" }) {
  return (
    <div className={`relative aspect-video overflow-hidden after:pointer-events-none after:absolute after:inset-0 after:rounded-[inherit] after:ring-1 after:ring-inset after:ring-black/10 dark:after:ring-white/[0.07] ${className}`}>
      <img
        src={src}
        alt=""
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
  const [isHovered, setIsHovered] = useState(false);
  const [isFocused, setIsFocused] = useState(false);
  const hasMultipleThumbnails = study.thumbnails && study.thumbnails.length > 1;
  const isActive = isHovered || isFocused;

  return (
    <motion.article
      data-build="box"
      initial={reducedMotion ? {} : { opacity: 0, y: 20 }}
      whileInView={reducedMotion ? {} : { opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-60px" }}
      transition={{ duration: 0.5, delay, ease: [0.25, 0.1, 0.25, 1] }}
    >
      <button
        type="button"
        onClick={onOpen}
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
        onFocus={() => setIsFocused(true)}
        onBlur={() => setIsFocused(false)}
        className={`case-card group relative w-full text-left rounded-3xl overflow-hidden cursor-pointer
          bg-[#f7f7f6] dark:bg-[#161616]
          ring-1 ring-black/[0.05] dark:ring-white/[0.07]
          transition-all duration-300 ease-out
          ${reducedMotion ? '' : 'hover:-translate-y-0.5 hover:ring-black/[0.08] dark:hover:bg-[#1b1b1b] dark:hover:ring-white/[0.12] hover:shadow-lg hover:shadow-black/[0.04]'}
          focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-[#0e0e0e]`}
        aria-label={`${study.title} – ${study.company}. View case study`}
      >
        <DotGrid />
        
        <div className="relative px-4 pt-4 pb-3 sm:px-6 sm:pt-6 sm:pb-4">
          <p className="case-eyebrow text-[12px] sm:text-[13px] text-[#6b6b6b] dark:text-[#8a8a8a] mb-1.5 sm:mb-2 flex items-center gap-1.5 font-medium">
            <CompanyLogo logo={study.logo} />
            {study.company}
          </p>
          <h3 className="case-title flex items-center gap-2 text-[18px] sm:text-[22px] md:text-[24px] lg:text-[26px] leading-[1.2] font-bold text-[#1a1a1a] dark:text-[#f2f2f2] mb-1 sm:mb-2">
            {study.title}
            <ArrowIcon className={`w-4 h-4 sm:w-5 sm:h-5 flex-shrink-0 opacity-0 -translate-x-1 transition-all duration-200 ${reducedMotion ? '' : 'group-hover:opacity-100 group-hover:translate-x-0'}`} />
          </h3>
          <p className="case-subtitle text-[13px] sm:text-[15px] text-[#555] dark:text-[#a1a1a1] leading-relaxed max-w-2xl">
            {study.subtitle}
          </p>
        </div>

        <div className={`relative transition-transform duration-300 ease-out origin-bottom ${reducedMotion ? '' : 'group-hover:scale-[1.015]'}`}>
          {hasMultipleThumbnails ? (
            <div className="grid grid-cols-2 gap-2 sm:gap-3 px-4 pb-4 sm:px-6 sm:pb-6">
              {study.thumbnails.map((thumb, i) => {
                const clip = study.video?.clips?.[i];
                if (clip) {
                  return (
                    <VideoThumbnail
                      key={thumb}
                      poster={thumb}
                      duration={clip.duration || 15}
                      isHovered={isActive}
                      badgeSize="small"
                      mobileBadgeSize="tiny"
                      className="rounded-xl sm:rounded-2xl"
                    />
                  );
                }
                return <StaticThumbnail key={thumb} src={thumb} className="rounded-xl sm:rounded-2xl" />;
              })}
            </div>
          ) : study.video?.clips?.[0] ? (
            <div className="px-4 pb-4 sm:px-6 sm:pb-6">
              <VideoThumbnail
                poster={study.thumbnails?.[0]}
                duration={study.video.clips[0].duration || 15}
                isHovered={isActive}
                className="rounded-xl sm:rounded-2xl"
              />
            </div>
          ) : (
            <div className="px-4 pb-4 sm:px-6 sm:pb-6">
              <StaticThumbnail src={study.thumbnails?.[0]} className="rounded-xl sm:rounded-2xl" />
            </div>
          )}
        </div>
      </button>
    </motion.article>
  );
}

export function StandardCaseCard({ study, index, onOpen }) {
  const reducedMotion = useReducedMotion();
  const delay = index * staggerDelay;
  const [isHovered, setIsHovered] = useState(false);
  const [isFocused, setIsFocused] = useState(false);
  const isActive = isHovered || isFocused;

  const hasVideo = study.video?.clips?.length > 0;
  const videoData = study.video?.clips?.[0];

  const CardWrapper = study.href ? 'a' : 'button';
  const cardProps = study.href 
    ? { href: study.href, target: "_blank", rel: "noopener noreferrer" }
    : { type: "button", onClick: onOpen };

  return (
    <motion.article
      data-build="box"
      initial={reducedMotion ? {} : { opacity: 0, y: 20 }}
      whileInView={reducedMotion ? {} : { opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-60px" }}
      transition={{ duration: 0.5, delay, ease: [0.25, 0.1, 0.25, 1] }}
      className="h-full"
    >
      <CardWrapper
        {...cardProps}
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
        onFocus={() => setIsFocused(true)}
        onBlur={() => setIsFocused(false)}
        className={`case-card group relative w-full h-full flex flex-col text-left rounded-3xl overflow-hidden cursor-pointer block
          bg-[#f7f7f6] dark:bg-[#161616]
          ring-1 ring-black/[0.05] dark:ring-white/[0.07]
          transition-all duration-300 ease-out
          ${reducedMotion ? '' : 'hover:-translate-y-0.5 hover:ring-black/[0.08] dark:hover:bg-[#1b1b1b] dark:hover:ring-white/[0.12] hover:shadow-lg hover:shadow-black/[0.04]'}
          focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-[#0e0e0e]`}
        aria-label={`${study.title} – ${study.company}. ${study.href ? 'Read case study on Medium' : 'View case study'}`}
      >
        <DotGrid />
        
        <div className="relative px-5 pt-5 pb-3 flex-1">
          <p className="case-eyebrow text-[13px] text-[#6b6b6b] dark:text-[#8a8a8a] mb-1.5 flex items-center gap-1.5 font-medium">
            <CompanyLogo logo={study.logo} />
            {study.company}
          </p>
          <h3 className="case-title flex items-center gap-2 text-[18px] md:text-[20px] leading-[1.25] font-bold text-[#1a1a1a] dark:text-[#f2f2f2] mb-1.5">
            <span className="flex-1">{study.title}</span>
            <ArrowIcon className={`w-4 h-4 flex-shrink-0 opacity-0 -translate-x-1 transition-all duration-200 ${reducedMotion ? '' : 'group-hover:opacity-100 group-hover:translate-x-0'}`} />
          </h3>
          <p className="case-subtitle text-[14px] text-[#555] dark:text-[#a1a1a1] leading-relaxed">
            {study.subtitle}
          </p>
        </div>

        <div className={`relative transition-transform duration-300 ease-out origin-bottom ${reducedMotion ? '' : 'group-hover:scale-[1.015]'}`}>
          {hasVideo ? (
            <div className="px-5 pb-5">
              <VideoThumbnail
                poster={study.thumbnails?.[0] || videoData.poster}
                duration={videoData.duration || 15}
                isHovered={isActive}
                className="rounded-2xl"
              />
            </div>
          ) : (
            <div className="px-5 pb-5">
              <StaticThumbnail src={study.thumbnail || study.thumbnails?.[0]} className="rounded-2xl" />
            </div>
          )}
        </div>
      </CardWrapper>
    </motion.article>
  );
}

function CompactThumbnail({ src, className = "" }) {
  return (
    <div className={`relative aspect-video overflow-hidden after:pointer-events-none after:absolute after:inset-0 after:rounded-[inherit] after:ring-1 after:ring-inset after:ring-black/10 dark:after:ring-white/[0.07] ${className}`}>
      <img
        src={src}
        alt=""
        loading="lazy"
        decoding="async"
        draggable={false}
        className="h-full w-full object-cover"
      />
    </div>
  );
}

export function CompactCaseCard({ study, index }) {
  const reducedMotion = useReducedMotion();
  const delay = index * staggerDelay;
  const [isHovered, setIsHovered] = useState(false);
  const [isFocused, setIsFocused] = useState(false);
  const isActive = isHovered || isFocused;

  return (
    <motion.article
      data-build="box"
      initial={reducedMotion ? {} : { opacity: 0, y: 16 }}
      whileInView={reducedMotion ? {} : { opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-40px" }}
      transition={{ duration: 0.4, delay, ease: [0.25, 0.1, 0.25, 1] }}
      className="h-full"
    >
      <a
        href={study.href}
        target="_blank"
        rel="noopener noreferrer"
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
        onFocus={() => setIsFocused(true)}
        onBlur={() => setIsFocused(false)}
        className={`case-card group relative w-full h-full flex items-start gap-3 sm:gap-4 text-left rounded-2xl overflow-hidden cursor-pointer
          bg-[#f7f7f6] dark:bg-[#161616]
          ring-1 ring-black/[0.05] dark:ring-white/[0.07]
          p-3 sm:p-4
          transition-all duration-300 ease-out
          ${reducedMotion ? '' : 'hover:-translate-y-0.5 hover:ring-black/[0.08] dark:hover:bg-[#1b1b1b] dark:hover:ring-white/[0.12] hover:shadow-md hover:shadow-black/[0.03]'}
          focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-[#0e0e0e]`}
        aria-label={`${study.title} – ${study.company}. Read case study on Medium`}
      >
        <DotGrid />
        
        <div className="relative flex-shrink-0 w-[112px] sm:w-[160px]">
          <CompactThumbnail 
            src={study.thumbnail || study.thumbnails?.[0]} 
            className="rounded-lg sm:rounded-xl"
          />
        </div>

        <div className="relative flex-1 min-w-0 py-0.5 sm:py-1">
          <p className="text-[11px] sm:text-[12px] text-[#6b6b6b] dark:text-[#8a8a8a] mb-0.5 sm:mb-1 flex items-center gap-1 sm:gap-1.5 font-medium">
            <CompanyLogo logo={study.logo} />
            {study.company}
          </p>
          <h3 className="text-[14px] sm:text-[16px] leading-[1.3] font-semibold text-[#1a1a1a] dark:text-[#f2f2f2] mb-0.5 sm:mb-1">
            {study.title}
            <ArrowIcon className={`inline-block ml-1.5 w-3.5 h-3.5 sm:w-4 sm:h-4 align-[-0.1em] opacity-0 -translate-x-1 transition-all duration-200 ${reducedMotion ? '' : 'group-hover:opacity-70 group-hover:translate-x-0'}`} />
          </h3>
          <p className="text-[12px] sm:text-[13px] text-[#555] dark:text-[#a1a1a1] leading-snug">
            {study.shortSubtitle || study.subtitle}
          </p>
        </div>
      </a>
    </motion.article>
  );
}
