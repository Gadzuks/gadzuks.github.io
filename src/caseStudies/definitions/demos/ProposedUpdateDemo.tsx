import { Check } from 'lucide-react'
import { Badge, Bar, Button, Collapse, Roll, Stage, Window, type Act } from './kit'
import { StateIcon } from './parts'
import './proposed-update.css'

// Reviewing a proposed update to a definition that is already verified.
// Beats: the definition opens with the proposal over it, its changes tracked
// in the text and the banner saying the agent still uses the approved
// version; the approver presses Update; the tracked changes resolve into the
// new text, the proposal folds away and the version rolls from 2 to 3. Plays
// once and holds the result; the page's Replay button runs it again.
//
// Real strings: the nav, the definition's name, badge and version, the
// banner, the definition text, the two buttons.

const NAV = ['Files', 'Definitions', 'Skills', 'Styles', 'Copy references', 'Tags']

type S = { applied: boolean; closed: boolean; version: number }

const initial: S = { applied: false, closed: false, version: 2 }
// The proposal is the frame that explains the feature on its own
const poster: S = initial

const REST = { wide: { x: 620, y: 340 }, compact: { x: 310, y: 318 } }

async function script(a: Act<S>) {
  await a.wait(2200)
  a.mark('update')
  await a.click({ at: 'update', x: 0.72, y: 0.62 })
  a.put({ applied: true })
  await a.wait(500)
  a.mark('fold')
  a.put({ closed: true, version: 3 })
  await a.move('rest')
  await a.wait(1500)
}

function Version({ s, className = '' }: { s: S; className?: string }) {
  return (
    <span className={`pu-version ${className}`}>
      <span className="pu-version__when" data-on={s.closed || undefined}>Updated just now</span>
      <Badge>
        Version <Roll>{String(s.version)}</Roll>
      </Badge>
    </span>
  )
}

function Definition({ s, compact }: { s: S; compact?: boolean }) {
  return (
    <div className="pu-detail">
      <div className="pu-head">
        <span className="pu-head__icon">
          <StateIcon state="verified" size={16} />
        </span>
        <span className="pu-head__title">Gross profit</span>
        <Badge tone="success">Verified</Badge>
        {!compact && <Version s={s} />}
      </div>

      <Collapse open={!s.closed} className="pu-banner-wrap">
        <div className="pu-banner">
          <span className="pu-banner__icon">
            <StateIcon state="edit" size={16} />
          </span>
          <span className="pu-banner__text">
            <b>Proposed update.</b> The agent still uses the approved version until you review this.
          </span>
          <span className="pu-banner__actions">
            <Button size="small" variant="ghost">Dismiss</Button>
            <Button size="small" variant="primary" data-target="update" icon={s.applied ? <Check size={12} strokeWidth={2} absoluteStrokeWidth /> : undefined}>
              {s.applied ? 'Updated' : 'Update'}
            </Button>
          </span>
        </div>
      </Collapse>

      <p className="pu-text" data-applied={s.applied || undefined}>
        <del className="pu-del"><span>Order</span></del>
        <ins className="pu-ins">Net</ins> revenue minus cost of goods <br className="pu-br" />
        <ins className="pu-ins">and shipping</ins>.
      </p>

      <div className="pu-sql">
        <Bar w={120} h={6} tone={3} />
        <Bar w={260} h={6} tone={2} />
        <Bar w={210} h={6} tone={2} />
        <Bar w={150} h={6} tone={2} />
        <Bar w={230} h={6} tone={2} />
      </div>
    </div>
  )
}

export default function ProposedUpdateDemo() {
  return (
    <Stage
      width={680}
      height={380}
      compact={{ below: 600, width: 358, height: 340 }}
      initial={initial}
      poster={poster}
      script={script}
      play="once"
      cursor={{ at: REST }}
      className="look-ht pu"
    >
      {(s, _rect, layout) => (
        <>
          {layout === 'wide' ? (
            <div className="ht-mask">
            <Window
              title="Definitions"
              className="ht-win pu-win"
              sidebarWidth={148}
              sidebar={
                <nav className="pu-nav">
                  <span className="pu-nav__group">Knowledge</span>
                  {NAV.map((n) => (
                    <span key={n} className="pu-nav__item" data-on={n === 'Definitions' || undefined}>
                      {n}
                    </span>
                  ))}
                </nav>
              }
            >
              <Definition s={s} />
            </Window>
            </div>
          ) : (
            <div className="ht-mask">
            <Window title="Definitions" className="ht-win pu-win" toolbar={<Version s={s} className="pu-version--bar" />}>
              <Definition s={s} compact />
            </Window>
            </div>
          )}
          <span data-target="rest" style={{ position: 'absolute', left: REST[layout].x, top: REST[layout].y }} />
        </>
      )}
    </Stage>
  )
}
