# Rehearsal: Definitions case study demos

Filmed on the real page (`/work/definitions`) with the Stageshow scripts
(`.agents/skills/stageshow/scripts/film.mjs`, `jumps.mjs`, `layout.mjs`),
headless Chrome on Linux.

## AgentAnswerDemo (hero, `.aa`)

Gold: `ai-cards` (kept the thread anchored over the composer, placeholder
earlier turns, a card that opens in the thread with its own height and
confirms on its own button). Changed: the product (an agent answer with
citation pills), the payoff (a badge rolling Assumed to Verified and the
citation pill turning green), the framing (white page, no plate, the window
fading out at its foot as in `fade-crop`).

Beats: type and send, Thinking, answer streams, citations, proposal card,
Approve, citation turns green, hold, the turn fades and its space closes.
Loop about 13s.

Compact (358 x 340): the composer, footnote and proposal line are cropped
away and the question arrives sent, so the answer, pills and card stay whole.

## CitationEvolutionDemo (`.ce`)

Gold: `ai-chat` (thread over a composer, earlier turn as filler). Changed: no
cursor; the iteration rolls in the toolbar and is the one cause for each
change. Shipped state keeps the end of response list alongside the inline
pills, because that is what shipped. Loop about 9.4s.

## ProposedUpdateDemo (`.pu`)

Gold: `fade-crop` for the window and fade, `ai-cards` for the button that
confirms on itself. Plays once and holds the result; the page's Replay button
remounts it. Poster is the proposal itself, the frame that explains the
feature on its own.

## Gate

`film.mjs --gate` ends `rehearsal passed` for each demo at 1280 and 390, and
for `--states` at 1280. Coverage reads `inconclusive` on this VM because of
sampling gaps over 27ms; motion in those gaps was checked in 50 to 80ms
`--at` sheets for the approve, exit, update and fold beats.

## Lines that remain, and why

- `jump: ss-field__chars` (hero, wide): characters appearing as the question
  is typed. Instant typing feedback inside the kit's `Field`.
- `handoff shift: ss-roll__item`, 0.3px: inside the kit's `Roll`.
- `uneven: span.ss-bar runs into the top padding` (hero, evolution): earlier
  turns going up out of the masked thread, a deliberate crop.
- `touching` (evolution and proposed update at 390): a word space before an
  inline pill or tracked change, which reads as the space it is.
- `near aligned` (evolution, wide): the composer's placeholder sits inside
  the field's padding, as every chat composer does.

## Review

A fresh-eye review (`references/review.md`) flagged a plate on a white page,
a weak payoff on the proposed update, the hero's heavy Approved button, a
blank pill while the iteration label crossfaded, a placeholder question, a
double space after the resolved insertion, and a near-empty frame in the
hero's exit. All fixed. One finding stands: the reviewer read the shipped
state's duplicate pills as noise; they are kept because they are the shipped
design.

## Not checked

Dark theme (the page has none), touch devices, Safari and Firefox, and live
frame pacing on a real device.
