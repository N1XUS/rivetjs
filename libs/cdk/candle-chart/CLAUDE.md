# libs/cdk/candle-chart

> **Keep this file current:** ALWAYS update this CLAUDE.md in the same change whenever code in this directory changes (APIs, layout, commands, invariants, gotchas).

`attachCandleChart(root, options)` → `{ reading, visible, press, hover, key, input, blur, zoom, now, refresh, destroy }`; pure `groupCandles`, `phaseOf`, `stillCandles`, `timeStep`, `priceStep`. ui = `@rivetjs/ui/candle-chart`. Spec `docs/design/specs/2026-12-24-finance-components-design.md`.

## Files

| File                                    | What                                                                         |
| --------------------------------------- | ---------------------------------------------------------------------------- |
| `types.ts`                              | `Candle`, options, controller                                                |
| `attach.ts`                             | joins everything; one frame from top to bottom. Start here                   |
| `series.ts`                             | the candles of the app and their groups, continued with every price          |
| `view.ts`                               | which candles are on screen and how large: springs, throw, zoom, size change |
| `frame.ts`                              | one frame worked out: candles on screen, price scale, places                 |
| `reader.ts`                             | what is read: candle, note, range input                                      |
| `axes.ts`, `candles.ts`                 | draw the axes with their tags; candles, line, volume                         |
| `brush.ts`                              | canvas with colours and font of the page                                     |
| `marks.ts`                              | places what an app put on the chart                                          |
| `price-text.ts`                         | the price above the chart                                                    |
| `fingers.ts`, `mouse.ts`, `plot-box.ts` | fingers and pressed mouse; hover and wheel; where the plot is on screen      |
| `parts.ts`                              | finds the parts by attribute                                                 |
| `group.ts`, `scale.ts`, `still.ts`      | pure, shared with the server: grouping, scales, first picture                |

## Markup

```
[data-candle-chart]          gets data-drawn (the canvas has drawn), data-away (newest candle off to the right)
  [data-candle-price]        text: the price now; gets data-direction
  [data-candle-note]         text: what is read, or what the chart is
  [data-candle-plot]         position: relative; its size is the size of the canvas
    [data-candle-still]      the picture of the server; goes when the canvas has drawn
    [data-candle-canvas]
    [data-candle-color=ink|muted|line|up|down|accent|surface]   empty, their text colour is used
    [data-candle-input]      range input, one step per candle: keys and assistive technology
    [data-candle-mark]       data-price, data-time or both
  [data-candle-now]          a button, on show while the root has data-away
```

A mouse points by moving and pans by dragging; one finger pans, two zoom, one that rests points. Up and down is the page's.

## Invariants

- Prices are quotes: plain numbers, never minor units.
- `refresh()` reads the data (last group only) and wakes the loop; drawing, price digits and `aria-valuetext` at most once per frame, nothing off screen / hidden.
- `right` = base candle at the right edge, `scale` = log of pixels per base candle; both also mean something in the middle of a size change.
- A size change draws every fine candle on its way into its group (`joined` 0 → 1); asked again halfway it turns around.
- `[data-candle-mark]` (data-price / data-time): transform per frame, `hidden` out of sight, goes with its candle in a size change. The loop sleeps: `refresh()` after a mark changed.
- Only plot, canvas, colours are required. Price and note are looked up when written: they may come later. A press on a control in the plot (`controlIn`) is not a pan.
- Colours = computed text colour of the `[data-candle-color]` elements, read again in `recheck` (theme).
- Rising candles are hollow from 5 px body width on: direction without colour.
- What is read is settled before anything is drawn: labels make room for it. Painting makes no object per candle (one `shape` is used again).

## Tests

- `../tests/candle-chart.browser.test.tsx`; parts of the ui with content of an app `../tests/shop-parts-charts.browser.test.tsx`; ui `libs/ui/tests/finance-set.server.test.tsx`; production pages: ui-docs examples `candle-chart-*`, `showcase-finance`.
