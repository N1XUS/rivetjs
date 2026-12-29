# libs/ui/src/components/radar-chart

> **Keep this file current:** ALWAYS update this CLAUDE.md in the same change whenever code in this directory changes (APIs, layout, commands, invariants, gotchas).

`@rivetjs/ui/radar-chart`: compares several measures, each on a spoke of its own. Rivet's own component with the data-driven API of `@rivetjs/ui/chart`. The server draws all of it, a chart ships no script.

## Files

| File              | What                                             |
| ----------------- | ------------------------------------------------ |
| `radar-chart.tsx` | props and markup. Start here                     |
| `radar-layout.ts` | data → paths, places, names and rows of tooltips |

## Markup

```
figure.chart.chart--radar.radar-chart[data-slot=chart]
  ul[chart-legend]                 with more than one series, or `showLegend`
  div[chart-plot]
    svg (0…100)                    rings, spokes, one shape per series with its dots
    div[chart-slot, role=group, tabIndex=0]…  one per category: hit area, dots, tooltip
    span…                          names around the chart, then the values of the rings
```

## Invariants

- Everything is worked out before the markup, as plain texts and numbers. `data`, `series` and the formatters are read once: other data = a new chart.
- Tooltips are CSS only (`:hover` / `:focus-visible` of a wedge); its `aria-label` says all values.
- A missing value counts as 0, a negative one stands in the middle.
- The first category stands at the top, the others follow clockwise. Points, sectors and polygons come from `../chart/polar-math.ts`.

## Tests

- `libs/ui/tests/charts-{pro,edges}.server.test.tsx`; pages: ui-docs `radar-chart-*`.
