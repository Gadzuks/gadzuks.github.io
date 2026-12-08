import { CaseStudyLayout, Chapter, Decisions, Figure, List, Prose, Section, Todo } from "../components";
import AgentAnswerDemo from "./demos/AgentAnswerDemo";
import CitationEvolutionDemo from "./demos/CitationEvolutionDemo";
import ProposedUpdateDemo from "./demos/ProposedUpdateDemo";

const FACTS = [
  {
    label: "Role",
    value: "Product designer on the Agentic CDP team. I led the UX for how the agent learns, shows and governs business definitions.",
  },
  {
    label: "Team",
    value: (
      <>
        Dave Dolben and Brandon Stein in engineering, Phoebe Caldwell in product, Carrie Noonan on Context Hub design and Lilian Zhu
        bringing field feedback. <Todo>confirm titles</Todo>
      </>
    ),
  },
  { label: "Timeline", value: "Sep 1 to Oct 2, 2026 for v1. About five weeks and 40 iterations." },
  { label: "Shipped", value: "GA on Oct 2. Inline citations on Oct 8. Definitions refresh on Oct 16." },
];

const DECISIONS = [
  { title: "States over settings", body: "Verified, assumed and in review show up in the answer, not buried in admin." },
  { title: "Approved definitions win", body: "One accountable source per term. Other context can inform a proposal but never competes after approval." },
  { title: "Freeze history", body: "Past answers keep what they used. Changes are signaled, never silently rewritten." },
  { title: "Approval belongs to people who can verify", body: "Everyone else corrects the agent through conversation, not by writing definitions." },
  {
    title: "Different situations, different signals",
    body: "Radio strips for competing assumptions, track changes for edits to a verified definition, and a distinct icon for each.",
  },
  { title: "Prototype as spec", body: "Brandon's plan for reviewing proposed updates says the prototype wins wherever it and the Figma disagree." },
  { title: "Capture first, review second", body: "A team decision in October: nothing a person tells the agent gets lost just because nobody has approved it yet." },
];

export default function DefinitionsCaseStudy() {
  return (
    <CaseStudyLayout
      slug="definitions"
      eyebrow="Hightouch · 2026"
      title="Making Agent Answers Trustworthy"
      intro="Our agent answers marketing questions by writing SQL. I designed how every answer shows the definitions it relied on, and how the right people verify them so the agent holds itself to what was approved."
      facts={FACTS}
      hero={
        <Figure
          demo={AgentAnswerDemo}
          caption="The final design in one loop. The answer cites what it relied on, green for a verified definition and yellow for an assumption. An approver verifies the assumption on the card and the citation turns green. Approving from chat is the review flow being built now; at GA, review happened in Context Hub. Sample data."
        />
      }
    >
      <Section title="The problem">
        <Prose>
          <p>
            The agent answers by writing SQL and calling tools. The same question could produce different SQL, and nothing told a
            marketer which version of “profit” or “active customer” the agent had used. We had a feature called Memories, but it was
            invisible in the answer, hard to review, and kept no record of who had vouched for what.
          </p>
          <p>So marketers did the rational thing and escalated to their data experts. An agent nobody trusts saves nobody time.</p>
        </Prose>
        <blockquote className="my-12 max-w-2xl border-l-2 border-gray-900 pl-6">
          <p className="text-2xl md:text-3xl font-bold leading-snug">
            “An assumption is just an unverified definition… Marketers never saved memories because they have no idea if the SQL is
            actually correct.”
          </p>
          <footer className="mt-4 text-sm text-gray-500">
            Phoebe Caldwell, product <Todo>confirm Phoebe is happy to be quoted publicly</Todo>
          </footer>
        </blockquote>
        <Prose>
          <p>
            So the design problem was never a settings page for memories. It was this: <strong>how does an agent show its assumptions,
            let the right person verify them, and then hold itself to what was verified?</strong>
          </p>
        </Prose>
      </Section>

      <Section title="What I did">
        <List
          items={[
            "Designed the whole system: definition states, the citation model, the session context drawer, the approver queue and version review.",
            "Prototyped working product behavior in Claude Design instead of static mocks, and recorded a Loom for each major turn so the team reacted to real interactions.",
            "Took positions in the systems debates on precedence, taxonomy, retrieval and who can approve, not only on screens.",
            "Reviewed engineering plans against the designs and made the calls they handed back to design.",
          ]}
        />
      </Section>

      <Section title="How the design evolved">
        <Prose className="mb-12">
          <p>About 40 iterations in five weeks, then three follow-up releases. Six turns mattered most.</p>
        </Prose>

        <Chapter index={1} when="Sep 1 to 4" title="Memories become definitions with states">
          <p>
            I reframed memories as definitions with three states: verified, assumed and in review. The first prototype colored inline
            citations by state, previewed them on hover, and added a Context button that showed everything a session used. Two days
            later I moved review into Context Hub as an approver queue triaged by impact. By Sep 4, an end-to-end prototype let you
            switch personas: the marketer sees a cited assumption, then the reviewer approves it.
          </p>
          <p>
            Trust needed two halves. Show what ran, and give an accountable person a way to fix it. Lilian's field feedback shaped the
            queue. Two early bets, Archive instead of Reject and no manual Create, got revisited later.
          </p>
        </Chapter>

        <Chapter index={2} when="Sep 8 to 18" title="Naming the thing and drawing its edges">
          <p>
            Dave opened a naming thread before committing a term to storage. Memories lost, because things that need approval are not
            memories. Then a customer's KPI dictionary challenged the idea that definitions only emerge from chat.
          </p>
          <p>
            I argued for precedence: once approved, a definition is the one source for its term, and other context only feeds
            proposals. When Dave tested that with standing rules that aren't definitions, I mapped those to what ChatGPT and Claude call
            memories and argued the difference is retrieval. Preferences load every session. Definitions load only when they apply.
          </p>
          <p>
            Phoebe's Sep 18 doc settled the boundary. A definition fixes the meaning of a term; a context file shapes how a job gets
            done. Unverified items became <strong>assumptions</strong> and approved ones became <strong>definitions</strong>.
          </p>
        </Chapter>

        <Chapter
          index={3}
          when="Sep 9 to Oct 8"
          title="Putting trust inside the answer"
          figure={
            <Figure
              demo={CitationEvolutionDemo}
              caption="One answer through three iterations: terms underlined by state in the Sep 1 prototype, citations gathered at the end of the response on Sep 9, and, as shipped on Oct 8, pills closing each paragraph alongside the full list. Sample data."
            />
          }
        >
          <p>
            After a working session with Brandon and Dave, I moved citations from inline underlines to the end of the response, where
            they open a drawer for that response. Past answers stay frozen on what they used, with a muted line when an assumption later
            changes. I tried a blue dot badge instead and cut it as too much overhead.
          </p>
          <p>
            People who can't approve correct the agent by replying in chat, since they usually wouldn't know the right definition anyway.
            Brandon turned the design into a citations pill, yellow for assumptions and green for verified. On Oct 8 we shipped inline
            citations: small pills at the end of each paragraph that show exactly what informed it, beside the full list at the end.
          </p>
        </Chapter>

        <Chapter index={4} when="Sep 11 to 25" title="Keeping the UI honest to the architecture">
          <p>
            Brandon's first milestone saved assumptions as real definitions flagged as assumed and injected them into the system prompt.
            Dave flagged that injection wouldn't scale and set a clear conflict order: the user's prompt, then definitions, then context
            files, then assumptions. He then moved them out of the prompt into files in the agent's sandbox.
          </p>
          <p>
            Green and yellow only mean something if the agent sees the same hierarchy the user sees. The states in the UI map to how the
            agent is told to weigh what it reads.
          </p>
        </Chapter>

        <Chapter
          index={5}
          when="Sep 21 to 29"
          title="Versions and the approver queue"
          figure={
            <Figure
              demo={ProposedUpdateDemo}
              replay
              caption="Reviewing a proposed update to a verified definition. The agent keeps using the approved version until a person reviews the tracked changes. Brandon built this panel in Context Hub from my prototype and Figma frame."
            />
          }
        >
          <p>
            Phoebe framed the fork: should the agent create new assumptions, or version the ones it has? We chose versions, and she gave
            me the design priority. Make competing interpretations obvious before anyone approves.
          </p>
          <p>
            I shipped three prototype generations in four days. Sep 22 added picking between versions. On Sep 23, Approver Queue v3 used
            radio strips to compare competing versions of an assumption, and track changes for a proposed update to a definition that was
            already verified. A different situation deserves a different signal. On Sep 25, v4 gave new assumptions and updates their own
            icons and put a version row at the top of the page.
          </p>
          <p>
            Brandon and Phoebe then simplified the chrome in the real app. I agreed with the cuts and picked the one-line alert for viewing
            older versions.
          </p>
        </Chapter>

        <Chapter index={6} when="Sep 25 to Oct 16" title="Ship, then fold into Knowledge">
          <p>
            We went GA on Oct 2. Agents in the main chat now remember the assumptions they state, and those land in a Definitions tab in
            Context Hub for review, editing and approval. Answers show which definitions they used, a session context drawer shows
            everything a session relied on, and previously approved memories were carried over.
          </p>
          <p>
            In parallel, Carrie reframed Context Hub's Context page as Knowledge. For the rebuild on shared Knowledge components, I
            answered the two open questions (add brand profile and agent scope filters, and sort from table headers only) and kept our
            status icons: a question for a new assumption, an edit for a proposed edit, a check for a definition. The refresh shipped on
            Oct 16, credited to Brandon, Carrie and me.
          </p>
        </Chapter>
      </Section>

      <Section title="Key decisions">
        <Decisions items={DECISIONS} />
      </Section>

      <Section title="Outcome">
        <List
          items={[
            "Shipped to GA on Oct 2, 2026, with Dave, Brandon and me credited. Inline citations followed on Oct 8 and the Definitions refresh on Oct 16.",
            "At an internal field demo, technical account managers found the green and yellow citations extremely compelling. Ahead of launch, a customer stakeholder was described as excited about the update.",
            "The value the team named: metric definitions that stay consistent across sessions, and customers who trust the agent's analysis.",
            <>
              Metrics are still to come. <Todo>add adoption, escalation or citation usage numbers once they exist</Todo>
            </>,
          ]}
        />
      </Section>

      <Section title="Reflection and what's next">
        <Prose>
          <p>
            What I'd keep: shipping prototypes with Looms. The hard questions, like what a definition is, who approves and what happens
            to old answers, got answered because people were reacting to real behavior.
          </p>
          <p>
            What I'd do differently: name the taxonomy earlier. We spent a lot of cycles on context file versus definition that a short
            written rule settled. <Todo>confirm this reflection is yours, or replace it</Todo>
          </p>
          <p>Still in progress:</p>
        </Prose>
        <div className="mt-5">
          <List
            items={[
              "Change requests. An agent can flag an approved definition as wrong and propose a fix for a person to approve, without the proposal changing what other agents follow.",
              "The same review actions on every surface where the agent runs, with permissions enforced. Phoebe pushed for this because actions that lived in only one place kept causing problems.",
              "Asking the agent to save something as a definition now writes an assumption first and proposes approving it, so nothing is lost if nobody approves. If an approver rejects it, the assumption is deleted.",
              <>
                Anyone can suggest, and only approvers approve. <Todo>confirm whether the merged change dropped the suggestion gate</Todo>
              </>,
              "An open debate I'm part of: should marketers approve definition updates in chat? I lean toward a lighter signal, since the average marketer isn't the approver.",
            ]}
          />
        </div>
        <p className="mt-12 max-w-2xl">
          <Todo>confirm everyone named here is comfortable being named publicly</Todo>
        </p>
      </Section>
    </CaseStudyLayout>
  );
}
