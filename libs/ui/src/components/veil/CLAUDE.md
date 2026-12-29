# libs/ui/src/components/veil

> **Keep this file current:** ALWAYS update this CLAUDE.md in the same change whenever code in this directory changes (APIs, layout, commands, invariants, gotchas).

`@rivetjs/ui/veil`: a slow field of colours behind the content of a box, for a hero or a card. Rivet-authored. Spec `docs/design/specs/2026-12-23-voice-components-design.md`.

## Markup

| Part | Element                                                                       |
| ---- | ----------------------------------------------------------------------------- |
| root | `div[aria-hidden][data-slot=veil]`, `data-fade`, `data-active`, `data-paused` |

## Invariants

- A layer for any box: it fills its parent behind the content (`:has(> .effect)` in `effect.css`).
- The server renders the empty layer. `drawVeil` of `@rivetjs/cdk/effects` draws in it once it scrolls into view, and fades in.
- One side stays clear for text (`fade`). The pointer over the parent bends the field, not over the layer itself.

## Tests

- `libs/ui/tests/veil{,.server}.test.tsx`, `voice-refs.test.tsx`; pages: ui-docs `veil-*`.
