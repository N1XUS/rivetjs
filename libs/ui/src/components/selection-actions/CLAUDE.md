# libs/ui/src/components/selection-actions

> **Keep this file current:** ALWAYS update this CLAUDE.md in the same change whenever code in this directory changes (APIs, layout, commands, invariants, gotchas).

`@rivetjs/ui/selection-actions`: a text of which a sentence, or any selected piece, can be asked about, shortened or explained. Rivet-authored. Spec `docs/design/specs/2026-12-26-ai-parts-design.md`.

## Markup

| Part    | Element                                                                                  |
| ------- | ---------------------------------------------------------------------------------------- |
| root    | `div[role=group][data-selection-actions]`, a tab stop unless `picksSentences` is `false` |
| Content | `div[data-slot=selection-actions-content]`                                               |
| Bar     | `div[role=toolbar][data-selection-bar]`, `data-state`                                    |
| Action  | ui `Button[data-slot=selection-actions-action]`, ghost, `sm`                             |

## Invariants

- Picking, the mark and the place of the bar are `attachSelectionActions` of `@rivetjs/cdk/selection-actions`. Nothing is put into the text.
- What an action does is the work of the app: it gets the picked text.

## Tests

- `libs/ui/tests/ai-parts.test.tsx`; pages: ui-docs `selection-actions-*`.
