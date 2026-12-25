---
title: PriceTicker
description: "A list of live prices: digits that changed turn and light up, rows overtake each other."
template: reference
status: experimental
related: [components/candle-chart, components/order-book, components/trend-chip]
---

Use it for a handful of prices that change while somebody looks at them. For a long table, use [DataGrid](/components/data-grid/).

## Usage

::example{id=price-ticker-live}

## Anatomy

```tsx
import { PriceTicker } from "@rivetjs/ui/price-ticker";

const items = [
  { id: "fern", name: "Fern & Co", description: "Milan", price: 48.12, open: 47.27, history: [47.3, 47.9, 48.1] },
  { id: "moss", name: "Alder Moss", description: "Oslo", price: 16.03, open: 16.37 },
];

export default () => <PriceTicker items={items} label="Watchlist" sort="move" currency="EUR" />;
```

`open` is what a price is compared with, yesterday's close for example. Prices are plain numbers, not cents.

## Examples

### Rows that open

::example{id=price-ticker-open}

`onAction` makes a button of every row.

### Prices on request

::example{id=price-ticker-order}

## Decisions

- Set `items` as often as prices come. A frame writes the newest ones, and off screen, in a hidden tab or while it is paused nothing is written. Then the new prices are simply there.
- With `sort="move"` a row overtakes another one only when it is clearly ahead, or two equal ones would change places all the time.
- Rows do not move away from under a mouse or a finger.
- The small line gets a new point every `every` milliseconds. In between its last point moves.
- A narrow list leaves the small line out.

## With other components

- [CandleChart](/components/candle-chart/): Shows the row that was pressed.
- [Segment](/components/segment/): Chooses the order.

## Styling Reference

### CSS Classes

- `.price-ticker` - The root.
- `.price-ticker__head`, `.price-ticker__label`, `.price-ticker__pause` - Above the list.
- `.price-ticker__list`, `.price-ticker__row` - The list.
- `.price-ticker__words`, `.price-ticker__name`, `.price-ticker__description` - What it is.
- `.price-ticker__line`, `.price-ticker__drawing`, `.price-ticker__path`, `.price-ticker__dot` - The small line.
- `.price-ticker__numbers`, `.price-ticker__price`, `.price-ticker__change` - The numbers.

### CSS Variables

- `--price-ticker-row` - Height of a row.
- `--price-ticker-up`, `--price-ticker-down` - The two colours.
- `--price-ticker-surface` - What a row stands on, so that one can pass over another.

### Data Attributes

- `[data-direction="up"]`, `[data-direction="down"]` - On a row.
- `[aria-pressed]` - On the pause button.
- `[data-slot]`: `price-ticker`, `price-ticker-head`, `price-ticker-pause`, `price-ticker-list`, `price-ticker-row`.

## API Reference

See the [full module API](/api/rivetjs/ui/price-ticker/) for every named export and prop type.

| Prop             | Type                          | Default    | Description                                         |
| ---------------- | ----------------------------- | ---------- | --------------------------------------------------- |
| `items`          | `readonly PriceTickerItem[]`  | required   | `{ id, name, description?, price, open, history? }` |
| `sort`           | `"given" \| "name" \| "move"` | `"given"`  | `move` begins with what rose most                   |
| `isPaused`       | `boolean`                     | the button | Stops all of it                                     |
| `onPausedChange` | `(isPaused: boolean) => void` | -          | The button was pressed                              |
| `onAction`       | `(id: string) => void`        | -          | A row was pressed                                   |
| `every`          | `number`                      | `1000`     | Milliseconds between two points of the small line   |
| `digits`         | `number`                      | `2`        | Digits after the decimal sign                       |
| `currency`       | `string`                      | -          | ISO 4217 code                                       |
| `locale`         | `string`                      | provider   | Language of the numbers                             |
| `label`          | `Content`                     | -          | Above the list                                      |
| `labels`         | `Partial<PriceTickerLabels>`  | English    | `list`, `pause`                                     |

The other props go to the root `div`. For your own markup, use [`attachPriceTicker`](https://cdk.rivetjs.severyn.pro/foundations/price-ticker/).

## Accessibility

- It is a list. The order in the page follows when the rows have arrived, unless the focus is inside.
- The pause button stops everything that moves by itself.
- Prices are not read out on their own: that would be all the time.
- A sign and an arrow say what the colour says.
- With reduced motion digits and rows change at once.

## Related Components

- [TrendChip](/components/trend-chip/): One change beside a number.
- [AnimatedNumber](/components/animated-number/): One number that changes.
