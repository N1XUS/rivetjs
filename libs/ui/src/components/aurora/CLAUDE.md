# libs/ui/src/components/aurora

> **Keep this file current:** ALWAYS update this CLAUDE.md in the same change whenever code in this directory changes (APIs, layout, commands, invariants, gotchas).

`@rivetjs/ui/aurora`: light that rises from the bottom edge of a box, behind its content. Rivet-authored. Spec `docs/design/specs/2026-12-23-voice-components-design.md`.

## Markup

| Part | Element                                                                                          |
| ---- | ------------------------------------------------------------------------------------------------ |
| root | `div[aria-hidden][data-slot=aurora]`, `data-motion`, `data-status`, `data-active`, `data-paused` |

## Invariants

- A layer for any box: it fills its parent behind the content (`:has(> .effect)` in `effect.css`).
- The server renders the empty layer. `drawEffect` of `@rivetjs/cdk/effects` draws in it once it scrolls into view.

## Tests

- `libs/ui/tests/aurora{,.server}.test.tsx`, `voice-refs.test.tsx`; pages: ui-docs `aurora-*`.
