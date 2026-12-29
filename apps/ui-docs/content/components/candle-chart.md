---
title: CandleChart
description: "Live prices as candles that join, come apart, pan, zoom and are read. Also a line, or a table."
template: reference
status: experimental
related: [components/price-ticker, components/order-book, components/scrub-chart, components/segment]
---

Use it for prices with an open, a high, a low and a close. For one value over time, use [ScrubChart](/components/scrub-chart/) or [Chart](/components/chart/). The behaviour alone, for your own markup: [`@rivetjs/cdk/candle-chart`](site:cdk/foundations/candle-chart/).

## Usage

```tsx
import { CandleChart } from "@rivetjs/ui/candle-chart";
```

::example{id=candle-chart-live}

## Anatomy

```tsx
<CandleChart data={data} last={last()} label="Coffee">
  <CandleChart.Head>
    <CandleChart.Now>
      <CandleChart.Price />
      <CandleChart.Note />
    </CandleChart.Now>
    {/* what chooses the size and the kind */}
  </CandleChart.Head>
  <CandleChart.Body>
    <CandleChart.Plot>
      <CandleChart.Mark price={92.4}>You paid</CandleChart.Mark>
      <CandleChart.NowButton />
    </CandleChart.Plot>
    <CandleChart.Table />
  </CandleChart.Body>
</CandleChart>
```

Without children all of it is drawn, except `Mark`. A candle of `data`:

| Field                          | Type     | Description                                           |
| ------------------------------ | -------- | ----------------------------------------------------- |
| `time`                         | `number` | When it begins, in milliseconds. All are equally long |
| `open`, `high`, `low`, `close` | `number` | Prices, not cents. See `digits`                       |
| `volume`                       | `number` | Optional: the bars at the bottom                      |

## Examples

### Languages

::example{id=candle-chart-languages}

`digits`, `locale` and `timeZone`, or `formatPrice` and `formatTime` for anything else.

### Custom Marks

::example{id=candle-chart-custom-mark}

With `price` a mark is a row across the chart, with `time` a column, with both a point. It is moved with every frame, so put transforms of yours on something inside.

### Custom Layout

::example{id=candle-chart-custom-layout}

### Custom Table

::example{id=candle-chart-custom-table}

### A year of days

::example{id=candle-chart-days}

Candles of a day or more have dates below.

### The same prices as a table

::example{id=candle-chart-table}

`onRead` gives the candle under the mouse, the finger or the keys, and `null` afterwards.

[PriceTicker](/components/price-ticker/) and [OrderBook](/components/order-book/) have examples with this chart beside them.

## Customization

### Tailwind CSS

::example{id=candle-chart-custom-styles}

### Global CSS

```css
@layer components {
  .candle-chart {
    --candle-chart-up: var(--accent);
    --candle-chart-down: var(--foreground);
    --candle-chart-surface: var(--background);
  }

  .candle-chart__price {
    @apply text-2xl;
  }
}
```

The variables are set on the root, so give them to `.candle-chart` itself, not to a parent.

## Decisions

- `last` is the candle of this moment. The same `time` as the last one replaces it, a later one follows it. Set it as often as prices come: a frame draws the newest one, and off screen or in a hidden tab nothing is drawn.
- `size` joins neighbours at round times. The candles slide together on the way, and turn around when it changes again.
- Rising candles are hollow and falling ones are solid, so the direction does not depend on the colour.
- At the right edge the chart follows the price. Pan away and it stays, with a button back.
- One finger pans, two zoom, a finger that rests reads. Up and down scrolls the page.
- Times are in UTC unless `timeZone` says otherwise. Server and browser have to agree.
- Prices that change by themselves need a way to stop them. The chart follows `last`, so stop setting it.
- A press on a button in the plot is the button's: nothing is panned.
- `isSilent` turns off the ticks in the hand, which only a phone has.

## Styling Reference

### CSS Classes

- `.candle-chart` - The root.
- `.candle-chart__head`, `.candle-chart__now`, `.candle-chart__price`, `.candle-chart__note` - Above the chart.
- `.candle-chart__body`, `.candle-chart__plot`, `.candle-chart__canvas`, `.candle-chart__still`, `.candle-chart__color`, `.candle-chart__back` - The chart, its first picture and its colours.
- `.candle-chart__mark` - Something of yours on the chart.
- `.candle-chart__scroll`, `.candle-chart__table` - The table.

### CSS Variables

- `--candle-chart-up`, `--candle-chart-down` - Colours of the candles.
- `--candle-chart-accent` - The line.
- `--candle-chart-surface` - What it stands on.

### Data Attributes

- `[data-kind]` - `candles`, `line` or `table`.
- `[data-drawn]` - The canvas has taken over from the first picture.
- `[data-away]` - The newest candle is off to the right.
- `[data-slot]`: `candle-chart`, `candle-chart-head`, `candle-chart-price`, `candle-chart-note`, `candle-chart-plot`, `candle-chart-mark`, `candle-chart-now`, `candle-chart-table`.

## API Reference

See the [full module API](/api/rivetjs/ui/candle-chart/) for every named export and prop type.

### CandleChart

| Prop          | Type                                     | Default     | Description                                                             |
| ------------- | ---------------------------------------- | ----------- | ----------------------------------------------------------------------- |
| `data`        | `readonly Candle[]`                      | required    | The past, oldest first. Another array starts again                      |
| `last`        | `Candle`                                 | -           | The candle of this moment                                               |
| `size`        | `number`                                 | `1`         | How many neighbours are one candle                                      |
| `kind`        | `"candles" \| "line" \| "table"`         | `"candles"` | How it is shown                                                         |
| `height`      | `number`                                 | `340`       | Height of the plot in pixels                                            |
| `digits`      | `number`                                 | `2`         | Digits after the decimal sign                                           |
| `currency`    | `string`                                 | -           | ISO 4217 code for the price above                                       |
| `locale`      | `string`                                 | provider    | Language of numbers and times                                           |
| `timeZone`    | `string`                                 | `"UTC"`     | Where the clock is                                                      |
| `formatPrice` | `(price: number) => string`              | -           | Another way to write a price, wherever one stands                       |
| `formatTime`  | `(time: number, step: number) => string` | -           | Another way to write a time. From a `step` of a day on, dates are meant |
| `onRead`      | `(candle: Candle \| null) => void`       | -           | What is under the mouse, the finger or the keys                         |
| `label`       | `string`                                 | -           | What is shown                                                           |
| `children`    | `Content`                                | the parts   | The layout                                                              |
| `isSilent`    | `boolean`                                | `false`     | No ticks in the hand                                                    |
| `labels`      | `Partial<CandleChartLabels>`             | English     | Every word, see below                                                   |

The other props go to the root `div`.

### Parts

Each takes `class`, `style`, `ref` and the attributes of its element.

| Part                    | `children`                                                                                                    | Default                    |
| ----------------------- | ------------------------------------------------------------------------------------------------------------- | -------------------------- |
| `CandleChart.Head`      | `Content`                                                                                                     | `Now`                      |
| `CandleChart.Now`       | `Content`                                                                                                     | `Price` and `Note`         |
| `CandleChart.Price`     | None: its digits roll                                                                                         | -                          |
| `CandleChart.Note`      | `Content`, or a function of `{ candle() }`                                                                    | What is read, else `label` |
| `CandleChart.Body`      | `Content`                                                                                                     | `Plot` and `Table`         |
| `CandleChart.Plot`      | `Content` on top of the chart                                                                                 | `NowButton`                |
| `CandleChart.Mark`      | `Content`. It needs `price`, `time` or both                                                                   | -                          |
| `CandleChart.NowButton` | `Content`                                                                                                     | `labels.now`               |
| `CandleChart.Table`     | `(candle, { defaultCells }) => Content`: the cells of a row. `head` for those above, `rows` for how many (40) | Time and four prices       |

### useCandleChart

For a component of yours inside.

| State or action | Type             | Description                                           |
| --------------- | ---------------- | ----------------------------------------------------- |
| `reading()`     | `Candle \| null` | As in `onRead`                                        |
| `price()`       | `number`         | The newest one                                        |
| `isAway()`      | `boolean`        | The newest candle is off to the right                 |
| `now()`         |                  | Back to it                                            |
| `zoom(by)`      |                  | About the middle. 1.5 is closer, 1 / 1.5 further away |

### Labels

| Label                                  | Default                                |
| -------------------------------------- | -------------------------------------- |
| `chart`                                | "Prices, candle by candle"             |
| `now`                                  | "Back to now"                          |
| `time`, `open`, `high`, `low`, `close` | "Time", "Open", "High", "Low", "Close" |

## Accessibility

- The chart is a slider: arrow keys go from candle to candle and it says time, open, high, low and close.
- Plus and minus zoom, Escape ends reading.
- `kind="table"` shows the newest candles as a table. It changes with every new candle, not with every price.
- With reduced motion there is no throw, and sizes change at once.

## Related Components

- [Segment](/components/segment/): Chooses `size` and `kind`.
- [PriceTicker](/components/price-ticker/): Chooses what the chart shows.
- [OrderBook](/components/order-book/): What waits around the price.
- [ScrubChart](/components/scrub-chart/): One value over time.
- [Chart](/components/chart/): Charts without any script.
