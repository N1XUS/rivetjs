# libs/ui/src/components/answer-versions

> **Keep this file current:** ALWAYS update this CLAUDE.md in the same change whenever code in this directory changes (APIs, layout, commands, invariants, gotchas).

`@rivetjs/ui/answer-versions`: several answers to one question in one place, with a way back and forth and a button that asks for one more. Rivet-authored. Spec `docs/design/specs/2026-12-26-work-design.md`.

## Markup

| Part    | Element                                                                                                  |
| ------- | -------------------------------------------------------------------------------------------------------- |
| root    | `div[data-slot=answer-versions]`; a function child gets Content and `div[data-slot=answer-versions-bar]` |
| Content | `div[data-slot=answer-versions-content]`, `data-version` from 0                                          |
| Pager   | `div[role=group]`, `hidden` with one answer: ui `Button`, `span[role=status]`, ui `Button`               |
| Again   | ui `Button`, its icon with `data-turned` while an answer is written                                      |

## Invariants

- The app keeps the answers and says which one is shown (`index`, `count`). Behaviour is `attachAnswerVersions` of `@rivetjs/cdk/answer-versions`.
- `goes()` prepares the way before the first thing in the answer changes: in the press, and in the accessor the content reads (`shown`).
- Content is not made again for another version: what the function reads from `index()` changes.

## Tests

- `libs/ui/tests/work{,.server}.test.tsx`; pages: ui-docs `answer-versions-*`.
