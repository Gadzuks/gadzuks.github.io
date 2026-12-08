import { Check } from 'lucide-react'
import { Badge, Bar, Button, Collapse, Field, Roll, Stage, Stream, Text, Window, type Act } from './kit'
import { Cite, StateIcon } from './parts'
import './agent-answer.css'

// The hero: an agent answer that shows what it relied on, and a person who can
// vouch for it. Beats: a question is sent; the answer streams in and cites a
// verified definition (green) and an assumption (yellow); the agent proposes
// saving the assumption as a definition; an approver approves it on the card,
// the card's badge rolls to Verified and the citation in the answer turns
// green. The added turn then leaves around the window, and the loop starts on
// the same empty thread.
//
// Real strings: the question, the answer, the two citations, the proposal
// line, the card's title, body and badge, its two buttons.

const Q = 'How much gross profit came from loyalty members in October?'
const A = 'Loyalty members brought in $412K of gross profit in October, 38% of the total.'
const WORDS = A.split(' ').length

type S = {
  draft: string
  sent: boolean
  phase: 'idle' | 'thinking' | 'answer'
  words: number
  cites: boolean
  card: boolean
  approved: boolean
  cited: boolean
  leaving: boolean
}

const initial: S = { draft: '', sent: false, phase: 'idle', words: 0, cites: false, card: false, approved: false, cited: false, leaving: false }
const poster: S = { ...initial, sent: true, phase: 'answer', words: WORDS, cites: true, card: true, approved: true, cited: true }

const REST = { wide: { x: 662, y: 440 }, compact: { x: 326, y: 318 } }

async function script(a: Act<S>) {
  await a.wait(600)
  // The narrow design crops the composer away, so the question arrives sent
  if (a.layout === 'wide') {
    a.mark('type')
    await a.type('draft', Q, { interval: 26 })
    await a.wait(350)
  } else {
    await a.wait(400)
  }
  a.mark('send')
  a.put({ sent: true, draft: '' })
  await a.wait(400)
  a.put({ phase: 'thinking' })
  await a.wait(900)
  a.mark('stream')
  a.put({ phase: 'answer' })
  for (let i = 1; i <= WORDS; i++) {
    a.put({ words: i })
    await a.wait(45)
  }
  await a.wait(250)
  a.mark('cites')
  a.put({ cites: true })
  await a.wait(700)
  a.mark('card')
  a.put({ card: true })
  await a.wait(1300)
  a.mark('approve')
  await a.click({ at: 'approve', x: 0.75, y: 0.62 })
  a.put({ approved: true })
  await a.wait(450)
  a.mark('cited')
  a.put({ cited: true })
  await a.move('rest')
  await a.wait(2300)
  // The turn this loop added fades as one, then its space closes in a reverse
  // stagger and the earlier turns settle back over the composer
  a.mark('exit')
  a.put({ leaving: true })
  await a.wait(60)
  a.put({ card: false })
  await a.wait(80)
  a.put({ phase: 'idle' })
  await a.wait(80)
  a.put({ sent: false })
  await a.wait(900)
  await a.snap({ ...initial })
}

export default function AgentAnswerDemo() {
  return (
    <Stage
      width={720}
      height={500}
      compact={{ below: 620, width: 358, height: 340 }}
      initial={initial}
      poster={poster}
      script={script}
      cursor={{ at: REST }}
      className="look-ht aa"
    >
      {(s, _rect, layout) => (
        <>
          <div className="ht-mask">
          <Window title="Agent" className="ht-win aa-win">
            <div className="aa-body">
              <div className="aa-thread" data-crop>
                {[[130, '66%', '44%'], [150, '72%', '50%'], [190, '84%', '62%']].map(([q, a1, a2], i) => (
                  <div className="aa-past aa-step" key={i}>
                    <Bar w={q!} h={30} r={15} tone={1} className="aa-past-q" />
                    <Bar w={a1!} h={8} r={4} tone={2} />
                    <Bar w={a2!} h={8} r={4} tone={2} />
                  </div>
                ))}
                <div className="aa-turn" data-leaving={s.leaving || undefined}>
                <Collapse open={s.sent} reveal="drop" from="below">
                  <div className="aa-q aa-step">
                    <Text>{Q}</Text>
                  </div>
                </Collapse>
                <div className="aa-reply">
                  <Collapse open={s.phase === 'thinking'}>
                    <div className="aa-step"><Text className="aa-thinking">Thinking</Text></div>
                  </Collapse>
                  <Collapse open={s.phase === 'answer'}>
                    <p className="aa-answer aa-step">
                      <Stream text={A} count={s.words} />{' '}
                      <span className="aa-cites" data-on={s.cites || undefined}>
                        <Cite state="verified" label="Gross profit" />
                        <Cite state={s.cited ? 'verified' : 'assumed'} label="Loyalty member" data-target="cite" />
                      </span>
                    </p>
                  </Collapse>
                </div>
                <Collapse open={s.card} reveal="drop">
                  <div className="aa-propose aa-step">
                    <Text className="aa-line">Save my assumption as a definition?</Text>
                    <div className="aa-card" data-approved={s.approved || undefined}>
                      <div className="aa-card__head">
                        <span className="aa-card__icon" data-state={s.approved ? 'verified' : 'assumed'}>
                          <StateIcon state={s.approved ? 'verified' : 'assumed'} size={16} />
                        </span>
                        <span className="aa-card__title">Loyalty member</span>
                        <Badge tone={s.approved ? 'success' : 'warning'}>
                          <Roll variant="fade">{s.approved ? 'Verified' : 'Assumed'}</Roll>
                        </Badge>
                      </div>
                      <p className="aa-card__body">A customer with an active rewards account who ordered in the last 12 months.</p>
                      <div className="aa-card__actions">
                        <Button className="aa-dismiss">Dismiss</Button>
                        <Button variant={s.approved ? 'secondary' : 'primary'} data-target="approve" icon={s.approved ? <Check size={14} strokeWidth={2} absoluteStrokeWidth /> : undefined}>
                          {s.approved ? 'Approved' : 'Approve'}
                        </Button>
                      </div>
                    </div>
                  </div>
                </Collapse>
                </div>
              </div>
              <Field className="aa-composer" value={s.draft} placeholder="Ask about your customers" focused={!s.sent} />
              <Bar w={220} h={6} tone={1} className="aa-foot" />
            </div>
          </Window>
          </div>
          <span data-target="rest" style={{ position: 'absolute', left: REST[layout].x, top: REST[layout].y }} />
        </>
      )}
    </Stage>
  )
}
