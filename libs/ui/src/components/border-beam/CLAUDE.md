# libs/ui/src/components/border-beam

> **Keep this file current:** ALWAYS update this CLAUDE.md in the same change whenever code in this directory changes (APIs, layout, commands, invariants, gotchas).

`@rivetjs/ui/border-beam`: light along the edge of a box, `<Card><BorderBeam /></Card>`. The drawing is `beamField` of `@rivetjs/cdk/effects`. Spec `docs/design/specs/2026-12-23-voice-components-design.md`.

## Markup

```
div[data-slot=border-beam][aria-hidden]   data-motion, data-palette, data-status, data-active="false", data-paused
  div[data-slot=border-beam-glow]         look="glow": three copies of one ring; data-hidden after a change of look
  div[data-slot=border-beam-line]         look="line": light that turns behind the opening of a ring
  div[data-slot=border-beam-canvas]       every other look, and motion="voice"
```

## Invariants

- It fills its parent behind the content and takes its radius. The parent gets its `position` from `:has(> .effect)` in `effect.css`, so the markup of the server is final.
- `look="glow"` (unless `motion="voice"`) and `look="line"` are styles alone and ship no script. That is why the canvas with its client effect is a component of its own.
- The canvas starts when the beam scrolls into view.
- Each kind of light appears when it is first needed and then stays. The first render follows the values alone, the same way on the server and in the browser.

## Tests

- `libs/ui/tests/border-beam{,-style,.server}.test.tsx`; pages: ui-docs `border-beam-*`.
