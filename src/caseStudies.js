import { LOGOS } from "./companyLogos";

const film = (name) => ({
  sources: [
    { src: `/videos/${name}.webm`, type: "video/webm" },
    { src: `/videos/${name}.mp4`, type: "video/mp4" },
  ],
  poster: `/pictures/${name}-poster.png`,
  thumb: `/pictures/optimized/${name}-poster-240w.webp`,
});

export const CASE_STUDIES = [
  {
    id: "hightouch-agent",
    type: "featured",
    company: "Hightouch",
    logo: LOGOS.hightouch,
    title: "Making Agent Answers Trustworthy",
    subtitle: "Surfacing assumptions and verification for AI-generated data answers.",
    gradient: "from-sky-100 via-sky-50 to-white dark:from-sky-950 dark:via-sky-900/50 dark:to-[#191918]",
    accentColor: "sky",
    thumbnails: [
      `/pictures/definitions-agent-story-poster.png`,
      `/pictures/approvers-agent-story-poster.png`,
    ],
    video: {
      dialogTitle: "Making Agent Answers Trustworthy",
      dialogIntro:
        "Even a simple question about business data, 'what was our profit last quarter?', depends on assumptions like which revenue counts, which costs come out, and what 'last quarter' means. When asking an agent, they latently make those calls. I designed a solution to show which assumptions the agent is using and the SQL behind them, and let data specialists verify them.",
      clips: [
        {
          title: "Surfacing Assumptions in Chat",
          caption:
            "When a marketer asks a question, the answer shows which definitions the agent assumed and the SQL behind them. Each new assumption is sent to a review queue.",
          label:
            "Screen recording of the Hightouch agent answering a question about loyalty members. Hovering its citations shows the definitions it used, with Loyalty member marked Assumed. Opening Loyalty member shows its proposed SQL, and a message confirms it is waiting for review by approvers.",
          ...film("definitions-agent-story"),
        },
        {
          title: "Verifying Definitions",
          caption:
            "The review queue where a data specialist checks the business definition and SQL for each assumption, then approves or corrects it into a definition. The agent uses it from then on in future chat sessions.",
          label:
            "Screen recording of the Hightouch Definitions list filtered to Needs review. An approver opens the assumed definition Lapsed shopper, reviews its SQL and the session that used it, and verifies it. A later question to the agent then cites Lapsed shopper as Verified.",
          ...film("approvers-agent-story"),
        },
      ],
    },
  },
  {
    id: "datarobot-pipeline",
    type: "featured",
    company: "DataRobot",
    logo: LOGOS.dataRobot,
    title: "Visual Pipeline Orchestration",
    subtitle: "Drag-and-drop builder for ML workflows: add steps, wire them up, run.",
    gradient: "from-indigo-100 via-indigo-50 to-white dark:from-indigo-950 dark:via-indigo-900/50 dark:to-[#191918]",
    accentColor: "indigo",
    thumbnails: [
      `/pictures/datarobot-pipeline-poster.png`,
    ],
    video: {
      dialogTitle: "Visual Pipeline Orchestration",
      dialogIntro:
        "Machine learning workflows often involve multiple interconnected steps—data ingestion, feature engineering, model training, and deployment. I designed a visual pipeline builder that lets teams construct and orchestrate these workflows by dragging in steps and wiring them together.",
      clips: [
        {
          caption:
            "The visual pipeline builder showing a churn-prediction workflow. Steps like data ingestion, feature engineering, and model training connect through a drag-and-drop interface, with parallel branches for XGBoost and LightGBM training leading to evaluation and deployment.",
          label:
            "Screen recording of the DataRobot pipeline designer showing a churn-prediction workflow with connected steps for data ingestion, feature engineering, model training with XGBoost and LightGBM in parallel, evaluation metrics, and model deployment.",
          ...film("datarobot-pipeline"),
        },
      ],
    },
  },
  {
    id: "new-relic-apm",
    type: "standard",
    company: "New Relic",
    logo: LOGOS.newRelic,
    title: "The Evolution of APM Customer Experience",
    subtitle: "Redesigned summary tiles to surface actionable insights for vulnerability management.",
    gradient: "from-emerald-100 via-emerald-50 to-white dark:from-emerald-950 dark:via-emerald-900/50 dark:to-[#191918]",
    accentColor: "emerald",
    href: "https://medium.com/@jdemaria43/creating-signal-amongst-noise-the-evolution-of-apm-customer-experience-4085d42a658",
  },
  {
    id: "social-report",
    type: "standard",
    company: "Social Report",
    logo: LOGOS.socialReport,
    title: "Social Media Management Product Design",
    subtitle: "Designing a comprehensive social media management platform.",
    gradient: "from-orange-100 via-orange-50 to-white dark:from-orange-950 dark:via-orange-900/50 dark:to-[#191918]",
    accentColor: "orange",
    href: "https://medium.com/@jdemaria43/social-media-management-product-design-c71e95f82c84",
  },
];
