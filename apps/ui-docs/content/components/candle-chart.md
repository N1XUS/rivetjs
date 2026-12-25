---
title: CandleChart
description: "Live prices as candles that join, come apart, pan, zoom and are read. Also a line, or a table."
template: reference
status: experimental
related: [components/price-ticker, components/order-book, components/scrub-chart, components/segment]
---

Use it for prices with an open, a high, a low and a close. For one value over time, use [ScrubChart](/components/scrub-chart/) or [Chart](/components/chart/).

## Usage

::example{id=candle-chart-live}

## Anatomy

```tsx
import { CandleChart } from "@rivetjs/ui/candle-chart";

const data = [
  { time: 1798102800000, open: 98, high: 98.4, low: 97.9, close: 98.2, volume: 40 },
  { time: 1798102860000, open: 98.2, high: 98.3, low: 97.7, close: 97.8, volume: 62 },
];

export default () => <CandleChart data={data} label="Coffee" currency="EUR" />;
```

`time` is in milliseconds, every candle has the same length. Prices are plain numbers, not cents: quotes have their own number of digits, see `digits`. `children` stand beside the price.

## Examples

### A year of days

::example{id=candle-chart-days}

Candles of a day or more have dates below.

### The same prices as a table

::example{id=candle-chart-table}

`onRead` gives the candle under the mouse, the finger or the keys, and `null` afterwards.

### Rows that open

::example{id=price-ticker-open}

Another `data` starts again.

### Beside an order book

::example{id=order-book-market}



## Decisions

- `last` is the candle of this moment. The same `time` as the last one replaces it, a later one follows it. Set it as often as prices come: a frame draws the newest one, and off screen or in a hidden tab nothing is drawn.
- `size` joins neighbours at round times. The candles slide together on the way, and turn around when it changes again.
- Rising candles are hollow and falling ones are solid, so the direction does not depend on the colour.
- At the right edge the chart follows the price. Pan away and it stays, with a button back.
- One finger pans, two zoom, a finger that rests reads. Up and down scrolls the page.
- Times are in UTC unless `timeZone` says otherwise. Server and browser have to agree.
- Prices that change by themselves need a way to stop them. The chart follows `last`, so stop setting it.

## With other components

- [Segment](/components/segment/): Chooses `size` and `kind`.
- [PriceTicker](/components/price-ticker/): Chooses what the chart shows.
- [OrderBook](/components/order-book/): What waits around the price.

## Styling Reference

### CSS Classes

- `.candle-chart` - The root.
- `.candle-chart__head`, `.candle-chart__now`, `.candle-chart__price`, `.candle-chart__note` - Above the chart.
- `.candle-chart__body`, `.candle-chart__plot`, `.candle-chart__canvas`, `.candle-chart__still`, `.candle-chart__color`, `.candle-chart__back` - The chart, its first picture and its colours.
- `.candle-chart__scroll`, `.candle-chart__table` - The table.

### CSS Variables

- `--candle-chart-up`, `--candle-chart-down` - Colours of the candles.
- `--candle-chart-accent` - The line.
- `--candle-chart-surface` - What it stands on.

### Data Attributes

- `[data-kind]` - `candles`, `line` or `table`.
- `[data-drawn]` - The canvas has taken over from the first picture.
- `[data-away]` - The newest candle is off to the right.
- `[data-slot]`: `candle-chart`, `candle-chart-head`, `candle-chart-price`, `candle-chart-note`, `candle-chart-plot`, `candle-chart-now`, `candle-chart-table`.

## API Reference

See the [full module API](/api/rivetjs/ui/candle-chart/) for every named export and prop type.

| Prop       | Type                               | Default     | Description                                        |
| ---------- | ---------------------------------- | ----------- | -------------------------------------------------- |
| `data`     | `readonly Candle[]`                | required    | The past, oldest first. Another array starts again |
| `last`     | `Candle`                           | -           | The candle of this moment                          |
| `size`     | `number`                           | `1`         | How many neighbours are one candle                 |
| `kind`     | `"candles" \| "line" \| "table"`   | `"candles"` | How it is shown                                    |
| `height`   | `number`                           | `340`       | Height of the plot in pixels                       |
| `digits`   | `number`                           | `2`         | Digits after the decimal sign                      |
| `currency` | `string`                           | -           | ISO 4217 code for the price above                  |
| `locale`   | `string`                           | provider    | Language of numbers and times                      |
| `timeZone` | `string`                           | `"UTC"`     | Where the clock is                                 |
| `onRead`   | `(candle: Candle \| null) => void` | -           | What is under the mouse, the finger or the keys    |
| `label`    | `string`                           | -           | What is shown                                      |
| `children` | `Content`                          | -           | Beside the price                                   |
| `isSilent` | `boolean`                          | `false`     | No ticks in the hand                               |
| `labels`   | `Partial<CandleChartLabels>`       | English     | `now`, `open`, `high`, `low`, `close` and more     |

The other props go to the root `div`. For your own markup, use [`attachCandleChart`](https://cdk.rivetjs.severyn.pro/foundations/candle-chart/).

## Accessibility

- The chart is a slider: arrow keys go from candle to candle and it says time, open, high, low and close.
- Plus and minus zoom, Escape ends reading.
- `kind="table"` shows the newest 40 candles as a table. It changes with every new candle, not with every price.
- With reduced motion there is no throw, and sizes change at once.

## Related Components

- [ScrubChart](/components/scrub-chart/): One value over time.
- [Chart](/components/chart/): Charts without any script.
