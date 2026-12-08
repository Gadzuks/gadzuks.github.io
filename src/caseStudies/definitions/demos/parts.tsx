import type { ReactNode } from 'react'
import { CircleCheck, CircleHelp, PencilLine } from 'lucide-react'
import { Roll, States } from './kit'
import './hightouch.css'

export type DefState = 'assumed' | 'verified' | 'edit'

const GLYPH = { assumed: CircleHelp, verified: CircleCheck, edit: PencilLine }

/** The status icons the product uses: a question for an assumption, a check
 * for a definition, an edit for a proposed edit. One crossfades into the next. */
export function StateIcon({ state, size = 12 }: { state: DefState; size?: number }) {
  return (
    <States
      value={state}
      states={Object.fromEntries(
        (Object.keys(GLYPH) as DefState[]).map((k) => {
          const G = GLYPH[k]
          return [k, <G key={k} size={size} strokeWidth={1.75} absoluteStrokeWidth aria-hidden />]
        }),
      ) as Record<DefState, ReactNode>}
    />
  )
}

/** A citation pill: the definition or assumption an answer relied on. */
export function Cite({ state, label, className, ...rest }: { state: DefState; label: string; className?: string } & Record<`data-${string}`, unknown>) {
  return (
    <span {...rest} className={`ht-cite${className ? ` ${className}` : ''}`} data-state={state}>
      <StateIcon state={state} />
      <span className="ht-cite__label">
        <Roll variant="fade">{label}</Roll>
      </span>
    </span>
  )
}
