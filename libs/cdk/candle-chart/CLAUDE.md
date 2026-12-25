# libs/cdk/candle-chart

> **Keep this file current:** ALWAYS update this CLAUDE.md in the same change whenever code in this directory changes (APIs, layout, commands, invariants, gotchas).

`attachCandleChart(root, options)` → `{ reading, visible, press, hover, key, input, blur, zoom, now, refresh, destroy }`; pure `groupCandles`, `phaseOf`, `stillCandles`, `timeStep`, `priceStep`. ui = `@rivetjs/ui/candle-chart`. Spec `docs/design/specs/2026-12-24-finance-components-design.md`.

## Files

- `data.ts` grouping, scale, first picture (shared with the server). `attach.ts` canvas and gestures.

## Invariants

- Prices are quotes: plain numbers, never minor units.
- `refresh()` reads the data (last group only) and wakes the loop; drawing, price digits and `aria-valuetext` at most once per frame, nothing off screen / hidden.
- `right` = base candle at the right edge, `scale` = log of pixels per base candle; both also mean something in the middle of a size change.
- A size change draws every fine candle on its way into its group (`joined` 0 → 1); asked again halfway it turns around.
- Colours = computed text colour of the `[data-candle-color]` elements, read again in `recheck` (theme).
- Rising candles are hollow from 5 px body width on: direction without colour.

## Tests

- `../tests/candle-chart.browser.test.tsx`; ui `libs/ui/tests/finance-set.server.test.tsx`; production pages: ui-docs examples `candle-chart-*`, `showcase-finance`.
