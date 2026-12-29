# libs/ui/src/components/glow-line

> **Keep this file current:** ALWAYS update this CLAUDE.md in the same change whenever code in this directory changes (APIs, layout, commands, invariants, gotchas).

`@rivetjs/ui/glow-line`: a bright line with a soft halo on the bottom edge of a box, behind its content. Rivet-authored. Spec `docs/design/specs/2026-12-23-voice-components-design.md`.

## Markup

| Part | Element                                                                                             |
| ---- | --------------------------------------------------------------------------------------------------- |
| root | `div[aria-hidden][data-slot=glow-line]`, `data-motion`, `data-status`, `data-active`, `data-paused` |

## Invariants

- A layer for any box: it fills its parent behind the content (`:has(> .effect)` in `effect.css`).
- The server renders the empty layer. `drawEffect` of `@rivetjs/cdk/effects` draws in it once it scrolls into view.

## Tests

- `libs/ui/tests/{aurora,glow-line.server,voice-refs}.test.tsx`; pages: ui-docs `glow-line-*`.
