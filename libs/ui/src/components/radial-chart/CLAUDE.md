# libs/ui/src/components/radial-chart

> **Keep this file current:** ALWAYS update this CLAUDE.md in the same change whenever code in this directory changes (APIs, layout, commands, invariants, gotchas).

`@rivetjs/ui/radial-chart`: one ring per value, for goals, gauges and progress rings. Rivet's own component with the data-driven API of `@rivetjs/ui/chart`. The server draws all of it, a chart ships no script.

## Markup

```
figure.chart.chart--radial.radial-chart[data-slot=chart]
  div[chart-plot]
    svg (0…100)                    the pale tracks, unless `showTrack={false}`
    div[chart-slot, role=group, tabIndex=0]…  one per value: svg with its ring, tooltip at the end of the ring
    div.chart__polar-center        `children`, `centerLabel`
  ul[chart-legend]                 `showLegend`
```

## Invariants

- Everything is worked out before the markup, as plain texts and numbers. `data` and the formatters are read once: other data = a new chart.
- Tooltips are CSS only (`:hover` / `:focus-visible` of a ring); its `aria-label` says name and value.
- The first value is the outermost ring. A value above `maxValue` ends at a full ring, one below 0 draws nothing.
- Angles as in `../chart/polar-math.ts`: degrees, counter-clockwise from 3 o'clock.

## Tests

- `libs/ui/tests/charts-pro.server.test.tsx`; pages: ui-docs `radial-chart-*`.
