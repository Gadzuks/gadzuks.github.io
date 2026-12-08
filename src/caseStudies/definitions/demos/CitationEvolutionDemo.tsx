import { Bar, Collapse, Field, Roll, Stage, Text, Window, type Act } from './kit'
import { Cite } from './parts'
import './citation-evolution.css'

// How citations moved through the iterations, told on one answer that never
// changes its words. Sep 1: the terms the agent relied on are underlined in
// their state's color. Sep 9: the underlines go and the citations gather at
// the end of the response. Oct 8, as shipped: pills also close each paragraph
// they back, alongside the full list. The iteration rolls in the toolbar, the
// one cause for every change, and it rolls back to Sep 1 to start again.
// No cursor: this is the system changing, not a person acting.
//
// Real strings: the iteration, two paragraphs, three citations.

type Step = 0 | 1 | 2
type S = { step: Step }

const STEPS = ['Prototype · Sep 1', 'Prototype · Sep 9', 'Shipped · Oct 8'] as const

const initial: S = { step: 0 }
const poster: S = { step: 2 }

async function script(a: Act<S>) {
  await a.wait(2600)
  a.mark('end-list')
  a.put({ step: 1 })
  await a.wait(3000)
  a.mark('inline')
  a.put({ step: 2 })
  await a.wait(3400)
  a.mark('back')
  a.put({ step: 0 })
  await a.wait(400)
}

function Term({ state, on, children }: { state: 'verified' | 'assumed'; on: boolean; children: string }) {
  return (
    <span className="ce-term" data-state={state} data-on={on || undefined}>
      {children}
    </span>
  )
}

export default function CitationEvolutionDemo() {
  return (
    <Stage width={640} height={340} compact={{ below: 560, width: 358, height: 340 }} initial={initial} poster={poster} script={script} className="look-ht ce">
      {(s) => (
        <div className="ht-mask">
        <Window
          title="Agent"
          className="ht-win ce-win"
          toolbar={
            <span className="ce-step">
              <Roll>{STEPS[s.step]}</Roll>
            </span>
          }
        >
          <div className="ce-body">
            <div className="ce-thread" data-crop>
            <div className="ce-past">
              <Bar w={150} h={30} r={15} tone={1} className="ce-q" />
              <Bar w="78%" h={8} r={4} tone={2} />
              <Bar w="54%" h={8} r={4} tone={2} />
            </div>
            <div className="ce-q">
              <Text>How did loyalty members do in October?</Text>
            </div>
            <div className="ce-answer">
              <p className="ce-p">
                <Term state="assumed" on={s.step === 0}>Loyalty members</Term> drove 38% of{' '}
                <Term state="verified" on={s.step === 0}>gross profit</Term>.{' '}
                <span className="ce-inline" data-on={s.step === 2 || undefined}>
                  <Cite state="verified" label="Gross profit" />
                  <Cite state="assumed" label="Loyalty member" />
                </span>
              </p>
              <p className="ce-p">
                Most came from <Term state="verified" on={s.step === 0}>repeat orders</Term>.{' '}
                <span className="ce-inline" data-on={s.step === 2 || undefined}>
                  <Cite state="verified" label="Repeat order" />
                </span>
              </p>
            </div>
            <Collapse open={s.step > 0}>
              <div className="ce-foot">
                <span className="ce-list">
                  <span className="ce-list__label">Used</span>
                  <Cite state="assumed" label="Loyalty member" />
                  <Cite state="verified" label="Gross profit" />
                  <Cite state="verified" label="Repeat order" />
                </span>
              </div>
            </Collapse>
            </div>
            <Field className="ce-composer" value="" placeholder="Ask about your customers" />
            <Bar w={200} h={6} tone={1} className="ce-foot-bar" />
          </div>
        </Window>
        </div>
      )}
    </Stage>
  )
}
