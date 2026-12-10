import { LOGOS } from "./companyLogos";

// Product films shown in the home page's Product Films section, grouped by
// the piece of work they belong to. Each group has a heading, an optional
// `intro` (the problem, as a string or an array of paragraphs) and its films,
// shown two up. To add a film, put its webm and mp4 in public/videos/ and its
// poster in public/pictures/, named <name>-agent-story, then add an entry to
// its group's `films` (or a new group). Each film's optional `title` is its
// own short subtitle under the group heading; leave it out for a film that
// is alone in its group, so it doesn't repeat the heading. `href` is
// optional: set it to link the film's title to a case study page. `caption`
// is a string, or an array of strings for a caption of several paragraphs.

const film = (name) => ({
  sources: [
    { src: `/videos/${name}.webm`, type: "video/webm" },
    { src: `/videos/${name}.mp4`, type: "video/mp4" },
  ],
  poster: `/pictures/${name}-poster.png`,
});

export const FILM_GROUPS = [
  {
    heading: "Making Agent Answers Trustworthy",
    intro:
      "Even a simple question about business data, 'what was our profit last quarter?', depends on assumptions like which revenue counts, which costs come out, and what 'last quarter' means.  When asking an agent, they latently make those calls.  Even when getting a plausible sounding answer, a good amount of the time marketers would only feel confident if they asked a data specialist how to accurately answer a question.  Our solution was to show which assumptions the agent is using and the SQL behind them, and let data specialists verify them.",
    films: [
      {
        company: "Hightouch",
        logo: LOGOS.hightouch,
        title: "Surfacing Assumptions in Chat",
        caption:
          "I designed how the agent surfaces its assumptions in chat.  When a marketer asks a question, the answer shows which definitions the agent assumed and the SQL behind them, and each new assumption is sent to a review queue.",
        label:
          "Screen recording of the Hightouch agent answering a question about loyalty members. Hovering its citations shows the definitions it used, with Loyalty member marked Assumed. Opening Loyalty member shows its proposed SQL, and a message confirms it is waiting for review by approvers.",
        ...film("definitions-agent-story"),
      },
      {
        company: "Hightouch",
        logo: LOGOS.hightouch,
        title: "Verifying Definitions",
        caption:
          "I designed the review queue where a data specialist checks the business definition and SQL behind each assumption, then approves or corrects it.  Once a definition is verified, the agent uses it from then on in future sessions.",
        label:
          "Screen recording of the Hightouch Definitions list filtered to Needs review. An approver opens the assumed definition Lapsed shopper, reviews its SQL and the session that used it, and verifies it. A later question to the agent then cites Lapsed shopper as Verified.",
        ...film("approvers-agent-story"),
      },
    ],
  },
  {
    heading: "Planning the Calendar with Data",
    films: [
      {
        company: "Hightouch",
        logo: LOGOS.hightouch,
        caption:
          "Lifecycle marketers plan their sends in a spreadsheet, mostly recycling last year's calendar, and earlier insights left them asking what to do next. I designed a calendar in Hightouch with insights in a sidebar beside it, where any insight opens straight into planning with the agent.",
        label:
          "Screen recording of the Hightouch Calendar page. The busy grid cleans itself up into a lighter layout, then the Insights sidebar opens, an insight opens into its report, Start planning is clicked, and the agent replies with a planning canvas.",
        ...film("calendar-agent-story"),
      },
    ],
  },
];
