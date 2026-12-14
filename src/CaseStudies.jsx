import { useRef, useState } from "react";
import { CASE_STUDIES } from "./caseStudies";
import { FeaturedCaseCard, StandardCaseCard } from "./CaseCard";
import CaseStudyDialog from "./CaseStudyDialog";

export default function CaseStudies() {
  const [openStudy, setOpenStudy] = useState(null);
  const opener = useRef(null);

  // Hightouch is the hero card
  const heroCard = CASE_STUDIES.find(s => s.id === "hightouch-agent");
  // DataRobot is secondary featured (full-width)
  const secondaryCard = CASE_STUDIES.find(s => s.id === "datarobot-pipeline");
  // New Relic and Social Report are in a 2-column grid
  const gridCards = CASE_STUDIES.filter(s => s.type === "standard");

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

        {/* Grid: New Relic and Social Report */}
        {gridCards.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {gridCards.map((study, i) => (
              <StandardCaseCard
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
