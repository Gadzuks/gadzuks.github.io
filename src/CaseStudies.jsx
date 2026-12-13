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

      <div className="flex flex-col gap-6 md:gap-8">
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
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 md:gap-8">
          {standard.map((study, i) => (
            <StandardCaseCard
              key={study.id}
              study={study}
              index={featured.length + i}
            />
          ))}
        </div>
      </div>

      <CaseStudyDialog
        study={openStudy}
        opener={opener}
        onClose={() => setOpenStudy(null)}
      />
    </section>
  );
}
