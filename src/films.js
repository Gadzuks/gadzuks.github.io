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
    title: "Making Agent Answers Trustworthy",
    caption: "The agent flags the definition it assumed, shows the SQL it proposed, and sends it to approvers for review.",
    label:
      "Screen recording of the Hightouch agent answering a question about loyalty members. Hovering its citations shows the definitions it used, with Loyalty member marked Assumed. Opening Loyalty member shows its proposed SQL, and a message confirms it is waiting for review by approvers.",
    ...film("definitions-agent-story"),
  },
  {
    company: "Hightouch",
    title: "Proactive Insights on the Calendar",
    caption: "The calendar cleans itself up, insights open in a sidebar, and one turns into a plan with the agent.",
    label:
      "Screen recording of the Hightouch Calendar page. The busy grid cleans itself up into a lighter layout, then the Insights sidebar opens, an insight opens into its report, Start planning is clicked, and the agent replies with a planning canvas.",
    ...film("calendar-agent-story"),
  },
];
