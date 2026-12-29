# libs/ui/src/components/composed-chart

> **Keep this file current:** ALWAYS update this CLAUDE.md in the same change whenever code in this directory changes (APIs, layout, commands, invariants, gotchas).

`@rivetjs/ui/composed-chart`: bars, lines and areas on the same axes, without script.

## Markup

| Part                | Element                                                                          |
| ------------------- | -------------------------------------------------------------------------------- |
| frame, axes, legend | `renderFrame` of `../chart/chart.tsx`, kind `composed`                           |
| bars                | one HTML group per category, `aria-hidden`; stacked bars share one column        |
| lines, areas        | one `svg` over the bars, `viewBox="0 0 100 100"`, stretched, `aria-hidden`       |
| category            | `div[role=group][tabindex=0][data-slot=chart-slot]` with guide, dots and tooltip |

## Invariants

- `data`, `series` and the formatters are read once, when the chart is made: there is no state and no effect.
- The points of lines and areas lie at the middle of a category (`xOf`), so they stand over its bars.
- Guide, dots and tooltip are in the page from the start; CSS shows them on hover and focus. The `aria-label` of a category names all its values.
- Only bars are stacked. The axis takes the sums of stacked bars and the plain values of lines and areas.
- A missing value counts as 0.

## Tests

- `libs/ui/tests/charts-pro.server.test.tsx`, `charts-edges.server.test.tsx`.
