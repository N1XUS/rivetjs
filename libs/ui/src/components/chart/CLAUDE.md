# libs/ui/src/components/chart

> **Keep this file current:** ALWAYS update this CLAUDE.md in the same change whenever code in this directory changes (APIs, layout, commands, invariants, gotchas).

`@rivetjs/ui/chart`: area, line, bar and donut charts, sparkline. Rivet's own components with a data-driven API (`data` + `index` + `series`). The server draws all of it: SVG for lines and rings, HTML for bars, axes and labels. A chart ships no script.

## Files

| File             | What                                                                            |
| ---------------- | ------------------------------------------------------------------------------- |
| `area-line.tsx`  | `AreaChart`, `LineChart`, `Sparkline`. Start here                               |
| `bar.tsx`        | `BarChart`: lengths of upright and lying bars                                   |
| `bar-groups.tsx` | the markup both kinds of bars share                                             |
| `donut.tsx`      | `DonutChart`                                                                    |
| `types.ts`       | props and data types                                                            |
| `prepare.ts`     | props → rows, ticks, colors, formatted values; words of tooltips and strips     |
| `place.ts`       | percent, x of points and of bands, side of the tooltip                          |
| `line-paths.ts`  | paths of lines and areas, alone or stacked, with gaps                           |
| `strips.ts`      | the strip around each x value: place, name, dots, tooltip                       |
| `lines.tsx`      | svg of the lines                                                                |
| `figure.tsx`     | figure, legend, axes, grid around any plot; keeps options out of the attributes |
| `tooltip.tsx`    | tooltip                                                                         |
| `chart-math.ts`  | nice ticks, curves in a 100 × 100 drawing                                       |
| `polar-math.ts`  | points, sectors, polygons around (50, 50)                                       |
| `chart.tsx`      | re-exports for `pie-chart`, `radar-chart`, `radial-chart`, `composed-chart`     |

## Markup

```
figure.chart[data-slot=chart]  chart--<kind>; lying bars: data-orientation
  ul[chart-legend]
  frame
    y labels
    plot
      grid lines
      svg (lines, areas) or bars > group[chart-slot] > bar…, tooltip
      points                   `showDots`
      slots > slot[chart-slot, role=group, tabIndex=0] > guide, dots, tooltip
    x labels
```

## Invariants

- Everything is worked out before the markup, as plain strings and arrays: nothing reactive, nothing to resume. Other data = a new chart (`<Show keyed when={period()}>`).
- Tooltips are CSS only (`:hover` / `:focus-visible` of a strip); its `aria-label` says all values.
- Missing value (`null` / absent) = gap in a line (`connectNulls` joins), empty bar so the others keep their places, not in tooltips or names. In a stack it counts as 0.
- Functions that draw but are not components are lower-case and called, so the compiler makes no boundary for them.
- Curves never rise above or fall below the data (Fritsch–Carlson).
- Angles: degrees, counter-clockwise from 3 o'clock; SVG y grows downwards.
- `renderFrame` keeps five arguments: `composed-chart` calls it.

## Tests

- `libs/ui/tests/{chart-options,charts-c,charts-edges,charts-pro,data-display-pro,section-c}.server.test.tsx`; production pages: ui-docs examples `area-chart-*`, `line-chart-*`, `bar-chart-*`, `chart-*` and those of the four sibling charts.
