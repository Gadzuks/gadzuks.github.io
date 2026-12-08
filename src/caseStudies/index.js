// Every case study on the site. The home page lists these in order, and each
// one with a `load` gets its own page at /work/<slug>, code-split so the home
// page never downloads it.
//
// To add one: make a folder beside definitions/ with a default-exported page
// built from ./components, then add an entry here. Entries with `href` instead
// of `load` link out (older case studies that live on Medium).

export const CASE_STUDIES = [
  {
    slug: "definitions",
    company: "Hightouch",
    title: "Making Agent Answers Trustworthy",
    summary:
      "Turned the agent's hidden memories into definitions people can see in every answer and verify before the agent relies on them.",
    load: () => import("./definitions/DefinitionsCaseStudy.jsx"),
  },
  {
    company: "New Relic",
    title: "The Evolution of APM Customer Experience",
    summary:
      "Redesigned summary tiles to surface actionable insights, increasing vulnerability management add-on conversion by over 400%.",
    href: "https://medium.com/@jdemaria43/creating-signal-amongst-noise-the-evolution-of-apm-customer-experience-4085d42a658",
  },
  {
    company: "Social Report",
    title: "Social Media Management Product Design",
    summary: "Designing a comprehensive social media management platform.",
    href: "https://medium.com/@jdemaria43/social-media-management-product-design-c71e95f82c84",
  },
];

export const caseStudyPath = (study) => `/work/${study.slug}`;

export function findCaseStudy(pathname) {
  const match = pathname.match(/^\/work\/([^/]+)\/?$/);
  if (!match) return null;
  return CASE_STUDIES.find((s) => s.load && s.slug === match[1]) ?? null;
}

export function nextCaseStudy(study) {
  const pages = CASE_STUDIES.filter((s) => s.load);
  if (pages.length < 2) return null;
  return pages[(pages.indexOf(study) + 1) % pages.length];
}
