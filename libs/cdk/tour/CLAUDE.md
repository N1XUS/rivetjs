# libs/cdk/tour

> **Keep this file current:** ALWAYS update this CLAUDE.md in the same change whenever code in this directory changes (APIs, layout, commands, invariants, gotchas).

`@rivetjs/cdk/tour`: `attachTour(layer, { onMove })` → `{ go(target), close(), destroy }`; pure `lightOver` / `noteBeside` (`place.ts`), `canLight`. Steps, words and who gets the focus back = the caller. ui = `@rivetjs/ui/tour`. Spec `docs/design/specs/2026-12-24-small-components-design.md`.

## DOM contract

- `[data-tour data-open]` (fixed, whole window) > `[data-tour-light]` (radial gradient, hole of 8.5 px radius), `[data-tour-note]` ⊃ `[data-tour-text]`, `[data-tour-focus]`.
- Open state must be `visibility: visible` from the first moment (no transition of `visibility` on the way in): the focus moves in the same task.

## Invariants

- Light = one scaled picture, its size is set so that the dark covers the window at the smallest hole. No mask, no clip-path: transforms only.
- Target out of sight: scroll measured first (instantly, then back), light and note fly to the place it will have while the page scrolls smoothly.
- Person scrolls / window changes: both follow at once, no spring.
- Page outside is inert; keys are caught on the document (arrows by reading direction, Escape), a press beside the note = `"next"`.

- The note takes its new height on the spring of its way (`height`, one absolute box; `box-sizing: border-box`), the buttons stay at its lower edge.
- Words change in their place (ui `TextSwap`): the old text is gone before the new one can be read, both stand on the same lines.

## Tests

- `../tests/tour.browser.test.tsx`; ui `libs/ui/tests/small-set{,.server}.test.tsx`; examples `tour-*`.
