# libs/ui/src/components/voice-orb

> **Keep this file current:** ALWAYS update this CLAUDE.md in the same change whenever code in this directory changes (APIs, layout, commands, invariants, gotchas).

`@rivetjs/ui/voice-orb`: the round face of a voice call. The drawing is `orbField` of `@rivetjs/cdk/effects`. Spec `docs/design/specs/2026-12-23-voice-components-design.md`.

## Markup

`div[role=img][data-slot=voice-orb]` with `data-state`, `data-shape` (a name or `custom`), `data-paused`, `--voice-orb-size` > `div[data-slot=voice-orb-canvas]`. The name for screen readers: `aria-label`, else `label`, else the state from `labels`, else ours.

## Invariants

- The drawing starts when the orb scrolls into view. A change of any prop goes into the running drawing.
- Shapes are a module of their own, loaded with the first `shape` that is no circle. Until then, and for good when it cannot load, the orb is a circle and the shape grows out of it.
- The code for shapes can arrive after the orb has left the page: `draw` does nothing then.
- `palette` wins over the colors of the shape.

## Tests

- `libs/ui/tests/voice-orb{,-shape,.server}.test.tsx`, `voice-refs.test.tsx`; pages: ui-docs `voice-orb-*`.
