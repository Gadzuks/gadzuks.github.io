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
    <section id="case-studies" aria-labelledby="case-studies-heading" className="px-6 md:px-16 lg:px-24 max-w-6xl mx-auto py-32">
      <h2 id="case-studies-heading" data-build="box" className="text-sm font-semibold tracking-widest text-gray-900 border-b border-gray-900 inline-block pb-1 mb-12 md:mb-16">
        CASE STUDIES
      </h2>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5 md:gap-6">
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
