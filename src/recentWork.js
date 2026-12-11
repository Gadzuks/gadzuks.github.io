import { LOGOS } from "./companyLogos";

// The projects in the home page's Recent Work section, in order. Each one is a
// compact row on the page (company, title, intro and a peek at its videos)
// whose title opens a dialog with the videos and their captions.
//
// To add a project, add an object here:
//   company, logo   shown above the title (logo from companyLogos.js)
//   title           the project's heading; it's also the dialog's title
//   intro           optional: the problem, as a string or an array of paragraphs
//   videos          one or more films, shown two up in the dialog
//   hidden          optional: true keeps it here without rendering or loading it
//
// Each video is `{ title?, caption, label, ...film("<name>") }`:
//   film(name)      reads public/videos/<name>.webm and .mp4, the poster
//                   public/pictures/<name>-poster.png, and its peek thumbnail
//                   public/pictures/optimized/<name>-poster-240w.webp (made by
//                   `npm run film-thumbs` after adding the poster)
//   title           optional short subtitle; leave it out for a project's only
//                   video, so it doesn't repeat the project title
//   href            optional: links the video's title to a case study page
//   caption         a string, or an array of strings for several paragraphs
//   label           the screen-reader description of the film

const film = (name) => ({
  sources: [
    { src: `/videos/${name}.webm`, type: "video/webm" },
    { src: `/videos/${name}.mp4`, type: "video/mp4" },
  ],
  poster: `/pictures/${name}-poster.png`,
  thumb: `/pictures/optimized/${name}-poster-240w.webp`,
});

export const RECENT_WORK = [
  {
    company: "Hightouch",
    logo: LOGOS.hightouch,
    title: "Making Agent Answers Trustworthy",
    intro:
      "Even a simple question about business data, 'what was our profit last quarter?', depends on assumptions like which revenue counts, which costs come out, and what 'last quarter' means.  When asking an agent, they latently make those calls.  Even when getting a plausible sounding answer, a good amount of the time marketers would only feel confident if they asked a data specialist how to accurately answer a question.  I designed a solution to show which assumptions the agent is using and the SQL behind them, and let data specialists verify them.",
    videos: [
      {
        title: "Surfacing Assumptions in Chat",
        caption:
          "When a marketer asks a question, the answer shows which definitions the agent assumed and the SQL behind them.  Each new assumption is sent to a review queue.",
        label:
          "Screen recording of the Hightouch agent answering a question about loyalty members. Hovering its citations shows the definitions it used, with Loyalty member marked Assumed. Opening Loyalty member shows its proposed SQL, and a message confirms it is waiting for review by approvers.",
        ...film("definitions-agent-story"),
      },
      {
        title: "Verifying Definitions",
        caption:
          "The review queue where a data specialist checks the business definition and SQL for each assumption, then approves or corrects it into a definition.  The agent uses it from then on in future chat sessions.",
        label:
          "Screen recording of the Hightouch Definitions list filtered to Needs review. An approver opens the assumed definition Lapsed shopper, reviews its SQL and the session that used it, and verifies it. A later question to the agent then cites Lapsed shopper as Verified.",
        ...film("approvers-agent-story"),
      },
    ],
  },
  {
    // Hidden for now; remove `hidden` to show it again
    hidden: true,
    company: "Hightouch",
    logo: LOGOS.hightouch,
    title: "Planning the Calendar with Data",
    videos: [
      {
        caption:
          "Lifecycle marketers plan their sends in a spreadsheet, mostly recycling last year's calendar, and earlier insights left them asking what to do next. I designed a calendar in Hightouch with insights in a sidebar beside it, where any insight opens straight into planning with the agent.",
        label:
          "Screen recording of the Hightouch Calendar page. The busy grid cleans itself up into a lighter layout, then the Insights sidebar opens, an insight opens into its report, Start planning is clicked, and the agent replies with a planning canvas.",
        ...film("calendar-agent-story"),
      },
    ],
  },
];
