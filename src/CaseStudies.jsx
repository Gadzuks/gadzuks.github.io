import { useRef, useState } from "react";
import { CASE_STUDIES } from "./caseStudies";
import { FeaturedCaseCard, CompactCaseCard } from "./CaseCard";
import CaseStudyDialog from "./CaseStudyDialog";

export default function CaseStudies() {
  const [openStudy, setOpenStudy] = useState(null);
  const opener = useRef(null);

  // Hightouch is the hero card
  const heroCard = CASE_STUDIES.find(s => s.id === "hightouch-agent");
  // DataRobot is secondary featured (full-width)
  const secondaryCard = CASE_STUDIES.find(s => s.id === "datarobot-pipeline");
  // New Relic and Social Report are compact secondary cards
  const compactCards = CASE_STUDIES.filter(s => s.type === "standard");

  const handleOpen = (study, e) => {
    opener.current = e.currentTarget;
    setOpenStudy(study);
  };

  return (
    <section id="work" aria-label="Work" className="px-6 md:px-16 lg:px-24 max-w-6xl mx-auto pt-32 pb-24 scroll-mt-8">
      <h2 className="sr-only">Work</h2>

      <div className="space-y-6">
        {/* Hero: Hightouch full-width */}
        {heroCard && (
          <FeaturedCaseCard
            study={heroCard}
            index={0}
            onOpen={(e) => handleOpen(heroCard, e)}
          />
        )}

        {/* Secondary: DataRobot full-width */}
        {secondaryCard && (
          <FeaturedCaseCard
            study={secondaryCard}
            index={1}
            onOpen={(e) => handleOpen(secondaryCard, e)}
          />
        )}

        {/* Compact secondary cards: New Relic and Social Report */}
        {compactCards.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1 -mx-3 sm:-mx-4">
            {compactCards.map((study, i) => (
              <CompactCaseCard
                key={study.id}
                study={study}
                index={2 + i}
              />
            ))}
          </div>
        )}
      </div>

      <CaseStudyDialog
        study={openStudy}
        opener={opener}
        onClose={() => setOpenStudy(null)}
      />
    </section>
  );
}
