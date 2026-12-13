import { useRef, useState } from "react";
import { CASE_STUDIES } from "./caseStudies";
import { FeaturedCaseCard, StandardCaseCard } from "./CaseCard";
import CaseStudyDialog from "./CaseStudyDialog";

export default function CaseStudies() {
  const [openStudy, setOpenStudy] = useState(null);
  const opener = useRef(null);

  const featured = CASE_STUDIES.filter((s) => s.type === "featured");
  const standard = CASE_STUDIES.filter((s) => s.type === "standard");

  return (
    <section id="work" aria-label="Work" className="px-6 md:px-16 lg:px-24 max-w-6xl mx-auto pt-32 pb-24 scroll-mt-8">
      <h2 className="sr-only">Work</h2>

      <div className="space-y-20 md:space-y-24">
        {featured.map((study, i) => (
          <FeaturedCaseCard
            key={study.id}
            study={study}
            index={i}
            onOpen={(e) => {
              opener.current = e.currentTarget;
              setOpenStudy(study);
            }}
          />
        ))}
      </div>
      
      <div className="mt-20 md:mt-24 space-y-16 md:space-y-20 border-t border-gray-200 pt-20 md:pt-24">
        {standard.map((study, i) => (
          <StandardCaseCard
            key={study.id}
            study={study}
            index={featured.length + i}
          />
        ))}
      </div>

      <CaseStudyDialog
        study={openStudy}
        opener={opener}
        onClose={() => setOpenStudy(null)}
      />
    </section>
  );
}
