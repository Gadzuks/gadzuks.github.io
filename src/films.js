import { LOGOS } from "./companyLogos";

// Product films shown in the home page's Product Films section, in order. To
// add one, put its webm and mp4 in public/videos/ and its poster in
// public/pictures/, named <name>-agent-story, then add an entry here. `href`
// is optional: set it to link the film's title to a case study page.

const film = (name) => ({
  sources: [
    { src: `/videos/${name}.webm`, type: "video/webm" },
    { src: `/videos/${name}.mp4`, type: "video/mp4" },
  ],
  poster: `/pictures/${name}-poster.png`,
});

export const FILMS = [
  {
    company: "Hightouch",
    logo: LOGOS.hightouch,
    title: "Making Agent Answers Trustworthy",
    caption:
      "Even a simple question about the business, like \"what was our profit last quarter?\", depends on assumptions someone has to define, such as which revenue counts, which costs come out and what \"last quarter\" means. The agent made those calls without saying so, so marketers couldn't trust its answers and took them to data experts instead. I made the assumptions part of the answer. Each one shows which definitions the agent assumed and the SQL behind them, approvers confirm or correct those definitions, and once a definition is verified the agent uses it from then on.",
    label:
      "Screen recording of the Hightouch agent answering a question about loyalty members. Hovering its citations shows the definitions it used, with Loyalty member marked Assumed. Opening Loyalty member shows its proposed SQL, and a message confirms it is waiting for review by approvers.",
    ...film("definitions-agent-story"),
  },
  {
    company: "Hightouch",
    logo: LOGOS.hightouch,
    title: "Reviewing What the Agent Assumed",
    caption:
      "Assumptions only help if someone owns them. Approvers review each assumed definition with its SQL and where it was used, and one click verifies it so every later answer cites it in green.",
    label:
      "Screen recording of the Hightouch Definitions list filtered to Needs review. An approver opens the assumed definition Lapsed shopper, reviews its SQL and the session that used it, and verifies it. A later question to the agent then cites Lapsed shopper as Verified.",
    ...film("approvers-agent-story"),
  },
  {
    company: "Hightouch",
    logo: LOGOS.hightouch,
    title: "Planning the Calendar with Data",
    caption:
      "Lifecycle marketers plan their sends in a spreadsheet, mostly recycling last year's calendar, and earlier insights left them asking what to do next. I designed a calendar in Hightouch with insights in a sidebar beside it, where any insight opens straight into planning with the agent.",
    label:
      "Screen recording of the Hightouch Calendar page. The busy grid cleans itself up into a lighter layout, then the Insights sidebar opens, an insight opens into its report, Start planning is clicked, and the agent replies with a planning canvas.",
    ...film("calendar-agent-story"),
  },
];
