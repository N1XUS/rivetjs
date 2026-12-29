# libs/cdk/scrub-chart

> **Keep this file current:** ALWAYS update this CLAUDE.md in the same change whenever code in this directory changes (APIs, layout, commands, invariants, gotchas).

`@rivetjs/cdk/scrub-chart`: `attachScrubChart(root, options)` → `{ reading, hover, key, input, blur, refresh, press, cancel, destroy }`. ui = `@rivetjs/ui/scrub-chart` (draws). Spec `docs/design/specs/2026-12-23-touch-components-design.md`.

## Files

| File | What |
| --- | --- |
| `types.ts` | options, reading, controller |
| `attach.ts` | what is read, keys, mouse without a button. Start here |
| `fingers.ts` | read or scroll; follows up to two fingers, or the mouse with its button down |
| `plot-box.ts` | the measured box: which point is nearest |
| `picture.ts` | marks, dots, the copy of the part being read |

## Markup

```
[data-scrub-chart]                   gets data-reading, data-gliding
  [data-scrub-plot]                  the box the points are placed in
    [data-scrub-line]                the drawing
    [data-scrub-range] > * > *       two overflow: hidden windows and a place for the copy
    [data-scrub-mark=from|to]        hairline and dot, any number of each
      [data-scrub-dot]               moves up and down
    input[type=range][data-scrub-input]     0 … points - 1
```

- Only the plot is required (without it `attach` throws); range, marks, dots, input missing = skipped. Marks are looked up per point: any number of each kind, also ones that come later (ui `Tip` = one more `to`). A scrub chart nested in the content is not ours (`ownParts`).
- A press on a control inside the plot (`controlIn`) is the control's.
- State: `data-reading="point|range"`, `data-gliding` (points ≥ 12 px apart: CSS may put a transition on the transforms).

## Invariants

- `options.points` is read several times per move: give the same array while the line is the same (ui: `createPlaces`).
- Own pointer handling instead of `attachDrag`: two fingers count here. Reading starts sideways after 6 px, after 150 ms of rest, or with a second finger; up / down before that is the page's.
- The box is measured once per reading (and after a scroll or resize); then transforms only.
- The part being read = a clone (`cloneWithoutIds`) of the drawing behind two windows. No clip-path, no second path from the server.
- Mouse: over = read, drag = compare with where the button went down. Keys: native range input; Shift + key compares; Escape or blur ends.
- `onScrub` once per point, `null` at the end; the input goes back to the last point.
- Always left to right (time axis): `dir="ltr"` on the plot.

## Tests

- `../tests/scrub-chart.browser.test.tsx`; the seams between the files `../tests/scrub-chart-parts.browser.test.tsx`; ui `libs/ui/tests/scrub-chart.server.test.tsx`; cold first drag on a production page: ui-docs examples `scrub-chart-*`.
- `[data-scrub-range]` is optional (cashflow-line has none).
