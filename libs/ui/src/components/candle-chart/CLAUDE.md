# libs/ui/src/components/candle-chart

> **Keep this file current:** ALWAYS update this CLAUDE.md in the same change whenever code in this directory changes (APIs, layout, commands, invariants, gotchas).

`@rivetjs/ui/candle-chart`: live prices as candles, a line or a table. Behaviour and drawing = `@rivetjs/cdk/candle-chart`. Spec `docs/design/specs/2026-12-24-finance-components-design.md`.

## Files

| File                                | What                                                 |
| ----------------------------------- | ---------------------------------------------------- |
| `root.tsx`, `root-props.ts`         | `CandleChart`: puts everything together. Start here  |
| `candles.ts`                        | the candles out of the props, joined, for the table  |
| `words.ts`, `labels.ts`             | prices, times, what is read out; our English words   |
| `first-picture.ts`                  | what the server draws, places of marks in it         |
| `behavior.ts`                       | the cdk on the root, attached when the chart is seen |
| `context.ts`                        | what the root shares, `useCandleChart`               |
| `head.tsx`                          | Head, Now, Price, Note                               |
| `body.tsx`, `plot.tsx`, `still.tsx` | Body; Plot, NowButton; the picture of the server     |
| `mark.tsx`, `table.tsx`             | Mark; Table                                          |

## Invariants

- The canvas starts when the chart is seen (`clientEffect` `visible`), not with the first touch: prices are live.
- First picture and canvas use the same functions (`stillCandles`, `groupCandles`, `priceRange`).
- `attach()` compares the plot with the one it holds: an app may take the plot away and draw it again.
- A part that comes later calls `refresh()`; before the chart has begun that does nothing.
- Table rows are made anew with a new candle, size or data, not with a price (`newest`).
- Price and note are written by the cdk only into our own text; a note of the app reads the state.

## Tests

- `libs/ui/tests/finance-set.server.test.tsx`; cdk `libs/cdk/tests/{candle-chart,shop-parts-charts}.browser.test.tsx`; ui-docs examples `candle-chart-*`.
