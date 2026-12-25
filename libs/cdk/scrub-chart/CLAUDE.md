# libs/cdk/scrub-chart

> **Keep this file current:** ALWAYS update this CLAUDE.md in the same change whenever code in this directory changes (APIs, layout, commands, invariants, gotchas).

`@rivetjs/cdk/scrub-chart`: `attachScrubChart(root, options)` → `{ reading, hover, key, input, blur, refresh, press, cancel, destroy }`. ui = `@rivetjs/ui/scrub-chart` (draws). Spec `docs/design/specs/2026-12-23-touch-components-design.md`.

## DOM contract

- `[data-scrub-chart]` > `[data-scrub-plot]` > `[data-scrub-line]`, `[data-scrub-range] > * > *` (two `overflow: hidden` windows + place for the copy), `[data-scrub-mark=from|to] > [data-scrub-dot]`, `input[type=range]` (0 … points − 1).
- State: `data-reading="point|range"`, `data-gliding` (points ≥ 12 px apart: CSS may put a transition on the transforms).

## Invariants

- Own pointer handling instead of `attachDrag`: two fingers count here. Reading starts sideways after 6 px, after 150 ms of rest, or with a second finger; up / down before that is the page's.
- The box is measured once per reading (and after a scroll or resize); then transforms only.
- The part being read = a clone of the drawing behind two windows. No clip-path, no second path from the server.
- Mouse: over = read, drag = compare with where the button went down. Keys: native range input; Shift + key compares; Escape or blur ends.
- `onScrub` once per point, `null` at the end; the input goes back to the last point.
- Always left to right (time axis): `dir="ltr"` on the plot.

## Tests

- `../tests/scrub-chart.browser.test.tsx`; ui `libs/ui/tests/scrub-chart.server.test.tsx`; cold first drag on a production page: ui-docs examples `scrub-chart-*`.
- `[data-scrub-range]` is optional (cashflow-line has none).
