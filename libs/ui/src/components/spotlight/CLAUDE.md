# libs/ui/src/components/spotlight

> **Keep this file current:** ALWAYS update this CLAUDE.md in the same change whenever code in this directory changes (APIs, layout, commands, invariants, gotchas).

`@rivetjs/ui/spotlight`: a trail of colour behind the pointer, under the content of a box. Rivet-authored. Spec `docs/design/specs/2026-12-23-voice-components-design.md`.

## Markup

| Part | Element                                 |
| ---- | --------------------------------------- |
| root | `div[aria-hidden][data-slot=spotlight]` |

## Invariants

- A layer for any box: it fills its parent behind the content (`:has(> .effect)` in `effect.css`).
- Scrolling into view only attaches the listeners of the pointer (`drawSpotlight` of `@rivetjs/cdk/effects`). The canvas comes with the first pointer, and the loop stops when the trail has cooled.
- With reduced motion there is no trail.

## Tests

- `libs/ui/tests/{veil,spotlight.server,voice-refs}.test.tsx`; pages: ui-docs `spotlight-*`.
