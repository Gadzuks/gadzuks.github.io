import { useState, useRef, useMemo } from "react";
import { useDialKit } from "dialkit";
import DraggablePhoto from "./DraggablePhoto";
import DitheredText from "./DitheredText";
import ScrollCrab from "./ScrollCrab";
import BorderDrawButton from "./BorderDrawButton";
import SpaceNeedle from "./SpaceNeedle";
import Cloud from "./Cloud";
import WavyUnderline from "./WavyUnderline";
import CursorSwarm from "./CursorSwarm";
import CompanyLogo from "./CompanyLogo";
import { LOGOS } from "./companyLogos";
import Film from "./Film";
import PullChain from "./PullChain";
import { FILM_GROUPS } from "./films";

import ALL_PHOTOS from "./photoManifest.json";

const SLOTS = [
  { width: "clamp(160px, 18vw, 340px)", left: "22%", top: "35%" },
  { width: "clamp(140px, 15vw, 280px)", left: "35%", top: "55%" },
  { width: "clamp(160px, 17vw, 320px)", left: "15%", top: "58%" },
];

// Fisher-Yates, so every photo is equally likely to make the stack.
// Low-res photos carry a maxWidth that keeps them at 2x pixel density.
function pickRandom3(photos) {
  const shuffled = [...photos];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled.slice(0, 3).map((photo, i) => ({
    ...photo,
    ...SLOTS[i],
    width: photo.maxWidth ? `min(${SLOTS[i].width}, ${photo.maxWidth}px)` : SLOTS[i].width,
  }));
}

// Randomize on mount: rotation (-10 to 10 deg) and z-index order
function randomizePhotos(count) {
  const rotations = Array.from({ length: count }, () =>
    Math.round((Math.random() - 0.5) * 20)
  );
  // Shuffle z-index order so stacking varies per visit
  const indices = Array.from({ length: count }, (_, i) => i);
  for (let i = indices.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [indices[i], indices[j]] = [indices[j], indices[i]];
  }
  const zIndices = indices.map((order) => 10 + order);
  return { rotations, zIndices };
}

export default function App() {
  const [nameHovered, setNameHovered] = useState(false);
  const [activeCrab, setActiveCrab] = useState(null);
  const zCounter = useRef(20);
  const experienceListRef = useRef(null);
  const photos = useMemo(() => pickRandom3(ALL_PHOTOS), []);
  const initial = useMemo(() => randomizePhotos(photos.length), []);

  const dials = useDialKit("Controls", {
    drag: {
      scale: [1.05, 1, 1.2, 0.01],
      hoverScale: [1.02, 1, 1.1, 0.01],
      elastic: [1, 0, 1, 0.1],
      power: [0.1, 0, 2, 0.1],
      timeConstant: [100, 100, 2000, 50],
    },
    underline: {
      dotSize: [7.5, 1, 8, 0.5],
      dotGap: [4, 4, 20, 1],
      waveAmplitude: [3, 1, 8, 0.5],
      waveFrequency: [0.05, 0.05, 0.4, 0.01],
      waveSpeed: [0.75, 0.5, 6, 0.25],
      dotTaper: [0.3, 0, 1, 0.05],
    },
    dither: {
      interval: [750, 50, 2000, 50],
      amount: [0.05, 0, 1, 0.05],
      speed: [100, 10, 200, 10],
      burstCount: [3, 1, 10, 1],
    },
    swarm: {
      maxCursors: [10, 1, 24, 1],
      stiffness: [45, 10, 250, 5],
      damping: [10, 4, 30, 1],
      cursorSize: [1, 0.5, 2, 0.05],
      buildSpeed: [1, 0.3, 3, 0.1],
      scrollSpeed: [2, 0.5, 5, 0.1],
    },
    crab: {
      wobbleMax: [8, 0, 20, 1],
      springStiffness: [200, 50, 400, 10],
      springDamping: [25, 5, 50, 1],
      idleNudge: [16, 0, 20, 1],
      idleInterval: [1500, 1000, 10000, 500],
    },
    btnGrid: {
      cols: [50, 10, 80, 1],
      rows: [20, 3, 30, 1],
      gap: [1.75, 0, 5, 0.25],
      opacity: [0.6, 0.1, 1, 0.05],
      textPadX: [8, 0, 20, 1],
      textPadY: [4, 0, 12, 1],
    },
    btnWater: {
      dropRadius: [60, 20, 200, 5],
      dropStrength: [0.65, 0.05, 2, 0.05],
      waveSpeed: [0.5, 0.5, 4, 0.1],
      damping: [0.965, 0.9, 0.999, 0.001],
      speedNorm: [300, 100, 1000, 50],
      shadeStrength: [0.5, 0, 10, 0.5],
    },
    chain: {
      threshold: [28, 10, 60, 1],
      maxStretch: [120, 60, 200, 1],
      gravity: [5000, 500, 12000, 100],
      airDrag: [0.996, 0.97, 1, 0.001],
      retractStiffness: [320, 50, 1000, 10],
      retractDamping: [13, 2, 40, 1],
      swayKick: [260, 0, 800, 10],
    },
  });

  function bringToFront() {
    zCounter.current += 1;
    return zCounter.current;
  }

  return (
    <div className="min-h-screen bg-white text-gray-900 antialiased overflow-x-hidden">
      <PullChain {...dials.chain} />

      <section className="min-h-screen relative">
        {/* Collage container */}
        <div className="absolute inset-0 z-20 pointer-events-none">
          <div className="relative w-full h-full translate-x-[25%] -translate-y-[15%] md:translate-x-0 md:translate-y-0">
          {photos.map((photo, i) => (
            <DraggablePhoto
              key={photo.src680}
              src340={photo.src340}
              src680={photo.src680}
              largeWidth={photo.largeWidth}
              placeholder={photo.placeholder}
              alt={photo.alt}
              initialRotation={initial.rotations[i]}
              dragScale={dials.drag.scale}
              hoverScale={dials.drag.hoverScale}
              dragElastic={dials.drag.elastic}
              dragPower={dials.drag.power}
              dragTimeConstant={dials.drag.timeConstant}
              photoStyle={{ ...photo, zIndex: initial.zIndices[i] }}
              onBringToFront={bringToFront}
            />
          ))}
          </div>
        </div>

        {/* Text content */}
        <div className="relative flex items-center min-h-screen md:justify-end px-6 md:px-16 lg:px-24 max-w-6xl mx-auto pointer-events-none">
          <div className="pt-[35vh] md:pt-0 md:w-1/2 md:pl-8">
            <h1 data-build="write" className="text-5xl md:text-6xl lg:text-7xl font-bold tracking-tight">
              <a
                href="/JoeDeMaria_Resume.pdf"
                target="_blank"
                rel="noopener noreferrer"
                className="font-['Caveat'] pointer-events-auto cursor-pointer relative inline-block"
                data-play="sweep"
                onMouseEnter={() => setNameHovered(true)}
                onMouseLeave={() => setNameHovered(false)}
                onTouchStart={() => setNameHovered(true)}
                onTouchEnd={() => setNameHovered(false)}
              >
                Joe DeMaria
                <WavyUnderline
                  className="absolute -bottom-5 left-0 w-full"
                  dotSize={dials.underline.dotSize}
                  dotGap={dials.underline.dotGap}
                  waveAmplitude={dials.underline.waveAmplitude}
                  waveFrequency={dials.underline.waveFrequency}
                  waveSpeed={dials.underline.waveSpeed}
                  dotTaper={dials.underline.dotTaper}
                  hovered={nameHovered}
                />
              </a>
            </h1>
            <p data-build="type" className="mt-8 text-lg md:text-xl text-gray-600 leading-relaxed pointer-events-auto">
              I'm a Product Designer dedicated to building incredible user
              experiences. Working to transform marketing at{" "}
              <DitheredText
                text="Hightouch"
                href="https://hightouch.com"
                className="text-gray-600 hover:text-[var(--hightouch-accent)] transition-colors duration-300"
                interval={dials.dither.interval}
                amount={dials.dither.amount}
                speed={dials.dither.speed}
                burstCount={dials.dither.burstCount}
              />.
            </p>
          </div>
        </div>
      </section>

      {/* Recent Work */}
      <section id="recent-work" aria-labelledby="recent-work-heading" className="px-6 md:px-16 lg:px-24 max-w-6xl mx-auto pt-32 scroll-mt-8">
        <h2 id="recent-work-heading" data-build="box" className="text-sm font-semibold tracking-widest text-gray-900 border-b border-gray-900 inline-block pb-1 mb-20">
          RECENT WORK
        </h2>

        <div className="space-y-20 md:space-y-24">
          {FILM_GROUPS.filter((group) => !group.hidden).map((group) => (
            <div key={group.heading}>
              <p data-build="stamp" className="text-sm text-gray-400 mb-3 w-fit">
                <CompanyLogo logo={group.logo} />
                {group.company}
              </p>
              <h3 data-build="type" className={`text-[22px] md:text-2xl lg:text-[28px] leading-tight font-bold text-balance ${group.intro ? "mb-3" : "mb-6 md:mb-8"}`}>
                {group.heading}
              </h3>
              {group.intro && (
                <div className="mb-6 md:mb-8 space-y-4 text-gray-500 leading-relaxed text-pretty md:text-sm xl:text-base">
                  {[group.intro].flat().map((paragraph) => (
                    <p key={paragraph} data-build="box" className="whitespace-pre-wrap">{paragraph}</p>
                  ))}
                </div>
              )}

              {/* Each card spans three rows of the grid (title, film, caption)
                  as a subgrid, so cards side by side line up their films and
                  captions even when one title wraps to more lines */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-x-10 lg:gap-x-12 -mb-16">
                {group.films.map((film) => (
                  <article key={film.poster} className="min-w-0 grid grid-rows-subgrid row-span-3 content-start pb-16">
                    {film.title && (
                      <h4 data-build="type" className="row-start-1 text-lg lg:text-xl font-semibold mb-4 text-balance">
                        {film.href ? (
                          <a href={film.href} className="hover:text-gray-500 transition-colors">{film.title}</a>
                        ) : (
                          film.title
                        )}
                      </h4>
                    )}
                    <div data-build="box" className="row-start-2">
                      <Film sources={film.sources} poster={film.poster} title={film.title ?? group.heading} label={film.label} />
                    </div>
                    <div className="row-start-3 mt-5 space-y-4 text-gray-500 leading-relaxed text-pretty max-w-prose md:text-sm xl:text-base">
                      {[film.caption].flat().map((paragraph) => (
                        <p key={paragraph} data-build="box" className="whitespace-pre-wrap">{paragraph}</p>
                      ))}
                    </div>
                  </article>
                ))}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Case Studies */}
      <section className="px-6 md:px-16 lg:px-24 max-w-6xl mx-auto py-32">
        <h2 data-build="box" className="text-sm font-semibold tracking-widest text-gray-900 border-b border-gray-900 inline-block pb-1 mb-20">
          CASE STUDIES
        </h2>

        <div className="space-y-0 divide-y divide-gray-200">
          <a
            href="https://medium.com/@jdemaria43/creating-signal-amongst-noise-the-evolution-of-apm-customer-experience-4085d42a658"
            target="_blank"
            rel="noopener noreferrer"
            className="group block py-12 first:pt-0"
          >
            <p data-build="stamp" className="text-sm text-gray-400 mb-3 w-fit"><CompanyLogo logo={LOGOS.newRelic} />New Relic</p>
            <h3 data-build="type" className="text-2xl md:text-4xl font-bold mb-3 group-hover:text-gray-500 transition-colors">
              The Evolution of APM Customer Experience
            </h3>
            <p data-build="box" className="text-gray-500 w-fit">
              Redesigned summary tiles to surface actionable insights, increasing vulnerability management add-on conversion by over 400%.
            </p>
          </a>

          <a
            href="https://medium.com/@jdemaria43/social-media-management-product-design-c71e95f82c84"
            target="_blank"
            rel="noopener noreferrer"
            className="group block py-12"
          >
            <p data-build="stamp" className="text-sm text-gray-400 mb-3 w-fit"><CompanyLogo logo={LOGOS.socialReport} />Social Report</p>
            <h3 data-build="type" className="text-2xl md:text-4xl font-bold mb-3 group-hover:text-gray-500 transition-colors">
              Social Media Management Product Design
            </h3>
            <p data-build="box" className="text-gray-500 w-fit">
              Designing a comprehensive social media management platform.
            </p>
          </a>
        </div>
      </section>

      {/* Experience */}
      <section className="px-6 md:px-16 lg:px-24 max-w-6xl mx-auto py-32">
        <div ref={experienceListRef} className="relative">
          <h2 data-build="box" className="text-sm font-semibold tracking-widest text-gray-900 border-b border-gray-900 inline-block pb-1 mb-4">
            EXPERIENCE
          </h2>
          <p data-build="type" className="text-gray-500 mb-4">Over a decade thinking about people and how I can make their life 1% better using technology.</p>

          <div data-build="hop" className="relative h-8 mb-1">
            <ScrollCrab
              targetRef={experienceListRef}
              wobbleMax={dials.crab.wobbleMax}
              springStiffness={dials.crab.springStiffness}
              springDamping={dials.crab.springDamping}
              idleNudge={dials.crab.idleNudge}
              idleInterval={dials.crab.idleInterval}
              leftRange={["0%", "18%"]}
              size="text-lg md:text-xl"
              name="Clawdia"
              font="font-['Pacifico'] text-sm"
              clickAnimation="dip"
              activeCrab={activeCrab}
              setActiveCrab={setActiveCrab}
            />
            <ScrollCrab
              targetRef={experienceListRef}
              wobbleMax={dials.crab.wobbleMax}
              springStiffness={dials.crab.springStiffness}
              springDamping={dials.crab.springDamping}
              idleNudge={dials.crab.idleNudge}
              idleInterval={dials.crab.idleInterval + 600}
              leftRange={["20%", "30%"]}
              sineOffset={0.2}
              size="text-3xl md:text-4xl"
              name="Big Pinch"
              font="font-['Permanent_Marker'] text-base"
              clickAnimation="shake"
              activeCrab={activeCrab}
              setActiveCrab={setActiveCrab}
            />
            <ScrollCrab
              targetRef={experienceListRef}
              wobbleMax={dials.crab.wobbleMax}
              springStiffness={dials.crab.springStiffness}
              springDamping={dials.crab.springDamping}
              idleNudge={dials.crab.idleNudge}
              idleInterval={dials.crab.idleInterval + 1100}
              leftRange={["33%", "55%"]}
              sineOffset={0.4}
              size="text-base md:text-lg"
              name="Scooter"
              font="font-['Fredoka'] text-sm font-bold"
              clickAnimation="dash"
              activeCrab={activeCrab}
              setActiveCrab={setActiveCrab}
            />
            <ScrollCrab
              targetRef={experienceListRef}
              wobbleMax={dials.crab.wobbleMax}
              springStiffness={dials.crab.springStiffness}
              springDamping={dials.crab.springDamping}
              idleNudge={dials.crab.idleNudge}
              idleInterval={dials.crab.idleInterval + 400}
              leftRange={["58%", "72%"]}
              sineOffset={0.6}
              size="text-2xl md:text-3xl"
              name="Sandy"
              font="font-['Great_Vibes'] text-base"
              clickAnimation="spin"
              activeCrab={activeCrab}
              setActiveCrab={setActiveCrab}
            />
            <ScrollCrab
              targetRef={experienceListRef}
              wobbleMax={dials.crab.wobbleMax}
              springStiffness={dials.crab.springStiffness}
              springDamping={dials.crab.springDamping}
              idleNudge={dials.crab.idleNudge}
              idleInterval={dials.crab.idleInterval + 1500}
              leftRange={["75%", "90%"]}
              sineOffset={0.8}
              size="text-xl md:text-2xl"
              name="Shelby"
              font="font-['Silkscreen'] text-xs"
              clickAnimation="tilt"
              activeCrab={activeCrab}
              setActiveCrab={setActiveCrab}
            />
          </div>

          <div className="space-y-0 divide-y divide-gray-200">
          {[
            { company: "Hightouch", role: "Senior Product Designer", dates: "2025 – Present", url: "https://hightouch.com", brandColor: "var(--hightouch-accent)", logo: LOGOS.hightouch },
            { company: "DataRobot", role: "Staff Product Designer", dates: "2024 – 2025", url: "https://datarobot.com", brandColor: "#0736C4", logo: LOGOS.dataRobot },
            { company: "New Relic", role: "Senior → Lead Product Designer", dates: "2021 – 2024", url: "https://newrelic.com", brandColor: "#1CE783", logo: LOGOS.newRelic },
            { company: "Pipeline CRM", role: "Product Designer", dates: "2019 – 2021", url: "https://pipelinecrm.com", brandColor: "#0076BC", logo: LOGOS.pipelineCrm },
          ].map((job) => (
            <div
              key={job.company}
              className="py-6 flex justify-between items-baseline"
            >
              <div data-build="type">
                <h3 className="text-lg">
                  <a
                    href={job.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-bold transition-colors duration-200 hover:text-[var(--brand)]"
                    style={{ "--brand": job.brandColor }}
                  >
                    <CompanyLogo logo={job.logo} />
                    {job.company}
                  </a>
                </h3>
                <p className="text-sm text-gray-500">{job.role}</p>
              </div>
              <p data-build="stamp" className="text-sm text-gray-400">{job.dates}</p>
            </div>
          ))}
          <div className="py-6">
            <p data-build="type" className="text-gray-400 text-sm">+ Social Report, VPGame, and Microsoft (contracts)</p>
          </div>
        </div>

          <div className="mt-16 text-center">
            <div data-build="box" className="inline-block">
            <BorderDrawButton
              href="/JoeDeMaria_Resume.pdf"
              cols={dials.btnGrid.cols}
              rows={dials.btnGrid.rows}
              gap={dials.btnGrid.gap}
              opacity={dials.btnGrid.opacity}
              textPadX={dials.btnGrid.textPadX}
              textPadY={dials.btnGrid.textPadY}
              dropRadius={dials.btnWater.dropRadius}
              dropStrength={dials.btnWater.dropStrength}
              waveSpeed={dials.btnWater.waveSpeed}
              damping={dials.btnWater.damping}
              speedNorm={dials.btnWater.speedNorm}
              shadeStrength={dials.btnWater.shadeStrength}

            >
              VIEW MY RESUME
            </BorderDrawButton>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-gray-200 px-6 md:px-16 lg:px-24 max-w-6xl mx-auto py-20">
        <div className="flex flex-col md:flex-row md:justify-between md:items-center gap-8">
          <div>
            <p data-build="stamp" className="text-sm font-semibold tracking-widest text-gray-400 mb-2 w-fit">I'M AVAILABLE</p>
            <h2 data-build="write" className="text-4xl md:text-5xl font-bold font-['Caveat']">Let's Connect!</h2>
          </div>
          <div className="md:text-right">
            <a data-build="type" href="mailto:jdemaria43@gmail.com" className="inline-block text-lg font-semibold underline decoration-2 decoration-transparent hover:decoration-[#FFA745] transition-all duration-200">
              jdemaria43@gmail.com
            </a>
            <div data-build="hop" className="flex items-center gap-2 mt-2 md:justify-end text-gray-500">
              <a href="https://linkedin.com/in/joedemaria" target="_blank" rel="noopener noreferrer" className="hover:text-[#2E77B5] underline decoration-2 decoration-transparent hover:decoration-[#2E77B5] transition-all duration-200">LinkedIn</a>
              <div className="relative overflow-hidden w-12 h-12 flex items-end justify-center pointer-events-none">
                {/* White knockout layer so clouds are occluded */}
                <SpaceNeedle size={42} className="text-white relative z-[5]" />
                {/* Visible needle on top */}
                <SpaceNeedle size={42} className="text-gray-400 absolute bottom-0 left-1/2 -translate-x-1/2 z-10" />
                <Cloud variant={0} size={14} filled className="absolute text-gray-400 z-[15]" style={{ top: 16, animationName: "cloud-drift", animationDuration: "14s", animationTimingFunction: "linear", animationIterationCount: "infinite" }} />
                <Cloud variant={2} size={10} className="absolute text-gray-400/70 z-[1]" style={{ top: 24, animationName: "cloud-drift", animationDuration: "20s", animationTimingFunction: "linear", animationIterationCount: "infinite", animationDelay: "-8s" }} />
              </div>
              <span>Seattle, WA</span>
            </div>
          </div>
        </div>
      </footer>

      {/* Cursors build each `data-build` element as it scrolls into view */}
      <CursorSwarm {...dials.swarm} />
    </div>
  );
}
