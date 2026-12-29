# libs/ui/src/components/pie-chart

> **Keep this file current:** ALWAYS update this CLAUDE.md in the same change whenever code in this directory changes (APIs, layout, commands, invariants, gotchas).

`@rivetjs/ui/pie-chart`: pie, donut and donuts inside each other. Rivet's own component with the data-driven API of `@rivetjs/ui/chart`. The server draws all of it, a chart ships no script.

## Files

| File            | What                                               |
| --------------- | -------------------------------------------------- |
| `pie-chart.tsx` | props and markup. Start here                       |
| `pie-layout.ts` | data → paths, places, names, labels beside the pie |

## Markup

```
figure.chart.chart--pie.pie-chart[data-slot=chart]
  div[chart-plot]
    svg (0…100)                    lines to the labels, with `labels`
    div[chart-slot, role=group, tabIndex=0]…  one per slice: svg with its path, tooltip in its middle
    span…                          the labels, only for the outermost ring
    div.chart__polar-center        `children` or the total, `centerLabel`; only with a hole
  ul[chart-legend][data-legend]    names of the outermost ring; `breakdown` adds value and share
```

## Invariants

- Everything is worked out before the markup, as plain texts and numbers. `data` and the formatters are read once: other data = a new chart.
- Each slice is a layer of its own, so that CSS alone (`:hover` of the path, `:focus-visible` of the layer) shows its tooltip. Its `aria-label` says name, value and share.
- `rings` go from the outside in. The palette goes on from ring to ring.
- A negative value counts as 0; without any value above 0 all shares are 0 %.

## Tests

- `libs/ui/tests/charts-{pro,edges}.server.test.tsx`; pages: ui-docs `pie-chart-*`.
