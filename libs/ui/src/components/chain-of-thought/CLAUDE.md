# libs/ui/src/components/chain-of-thought

> **Keep this file current:** ALWAYS update this CLAUDE.md in the same change whenever code in this directory changes (APIs, layout, commands, invariants, gotchas).

`@rivetjs/ui/chain-of-thought`: what an answer was thought out from, a line that shimmers and counts while it goes on, and the steps below it. Rivet-authored.

## Markup

| Part    | Element                                                                                                         |
| ------- | --------------------------------------------------------------------------------------------------------------- |
| root    | ui `Disclosure[data-chain-of-thought]`, `data-streaming` while it works                                         |
| Trigger | ui `DisclosureHeading` > `DisclosureTrigger[data-slot=chain-of-thought-trigger]`: icon, `TextShimmer`, duration |
| Content | ui `DisclosureContent[data-slot=chain-of-thought-content]` > `DisclosureBody`                                   |
| Steps   | `div[role=list][data-slot=chain-of-thought-steps]`                                                              |
| Step    | `div[role=listitem][data-slot=chain-of-thought-step]`, `data-status`: `RunMark`, label, detail, children        |

## Invariants

- `isStreaming` opens it when a run begins. A moment after the end it folds by itself, unless somebody has pressed the line, has the focus or a selection in it (`utils/auto-fold.ts`).
- `label` and `detail` swap, seconds roll. All are plain props: nothing runs on a page where they stay.
- The mark of a step is `RunMark`, drawn by CSS from `data-status`. An own icon stands in its ring in place of the sign (`data-own`).

## Tests

- `libs/ui/tests/chain-of-thought{,.server}.test.tsx`; pages: ui-docs `chain-of-thought-*`.
