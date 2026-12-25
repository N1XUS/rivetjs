---
title: OrderBook
description: "What is for sale and what is wanted around a price, live. Slide over it to see what an order that deep costs."
template: reference
status: experimental
related: [components/candle-chart, components/price-ticker, components/number-stepper]
---

Use it beside a form that buys or sells, so that people see what their order does to the price.

## Usage

::example{id=order-book-live}

## Anatomy

```tsx
import { OrderBook } from "@rivetjs/ui/order-book";

const asks = [
  { price: 101.24, amount: 40 },
  { price: 101.26, amount: 60 },
];
const bids = [
  { price: 101.22, amount: 30 },
  { price: 101.2, amount: 50 },
];

export default () => <OrderBook asks={asks} bids={bids} levels={2} label="Fern & Co" currency="EUR" />;
```

Both sides begin with the best price. Prices are plain numbers, not cents.

## Examples

### Marks the order of a form

::example{id=order-book-form}

`order` marks the levels an order would take. `onPick` gives the amount of a pressed level back to the form.

### Beside its chart

::example{id=order-book-market}

Ten changes a second, and one switch that stops them.

## Decisions

- A row belongs to a price. When a level is eaten it goes, and the others move up.
- The bar is how much there is up to that level, the number what there is on it.
- An order costs every level at its own price, not all of it at the best one.
- Set `asks` and `bids` as often as they change. A frame shows the newest ones, and off screen or in a hidden tab nothing is written.
- A size rolls to its new number, unless it changes all the time: then it is only written, so that it can be read.
- A finger that rests a moment slides over the levels, a quick one scrolls the page. A press keeps a level, another press lets it go.

## With other components

- [CandleChart](/components/candle-chart/): The price over time.
- [NumberStepper](/components/number-stepper/): How much to buy.

## Styling Reference

### CSS Classes

- `.order-book` - The root.
- `.order-book__head`, `.order-book__label`, `.order-book__pause` - Above the book.
- `.order-book__body`, `.order-book__ladder`, `.order-book__row`, `.order-book__bar`, `.order-book__price`, `.order-book__amount`, `.order-book__number` - The levels.
- `.order-book__middle`, `.order-book__now`, `.order-book__words` - Between the sides.
- `.order-book__input` - The slider for keys.

### CSS Variables

- `--order-book-up`, `--order-book-down` - Colours of the sides.

### Data Attributes

- `[data-ordering]` - On the root while an order is marked.
- `[data-side="ask"]`, `[data-side="bid"]`, `[data-reached]` - On a row.
- `[data-slot]`: `order-book`, `order-book-head`, `order-book-pause`, `order-book-ladder`, `order-book-row`.

## API Reference

See the [full module API](/api/rivetjs/ui/order-book/) for every named export and prop type.

| Prop             | Type                                        | Default    | Description                                               |
| ---------------- | ------------------------------------------- | ---------- | --------------------------------------------------------- |
| `asks`           | `readonly BookLevel[]`                      | required   | `{ price, amount }`, best price first                     |
| `bids`           | `readonly BookLevel[]`                      | required   | The same for who buys                                     |
| `levels`         | `number`                                    | `6`        | Rows on each side. Read once                              |
| `order`          | `{ side: "buy" \| "sell"; amount: number }` | -          | An order that is filled in somewhere else                 |
| `onOrderChange`  | `(order: BookOrder \| null) => void`        | -          | The order under the mouse, the finger or the keys         |
| `onPick`         | `(order: BookOrder) => void`                | -          | A level was pressed or chosen with Enter                  |
| `isPaused`       | `boolean`                                   | the button | Stops all of it                                           |
| `onPausedChange` | `(isPaused: boolean) => void`               | -          | The button was pressed                                    |
| `digits`         | `number`                                    | `2`        | Digits after the decimal sign                             |
| `currency`       | `string`                                    | -          | ISO 4217 code of what an order costs                      |
| `locale`         | `string`                                    | provider   | Language of the numbers                                   |
| `label`          | `Content`                                   | -          | Above the book                                            |
| `isSilent`       | `boolean`                                   | `false`    | No ticks in the hand                                      |
| `labels`         | `Partial<OrderBookLabels>`                  | English    | `gap`, `buy(amount, cost)`, `sell(amount, cost)` and more |

The other props go to the root `div`. For your own markup, use [`attachOrderBook`](https://cdk.rivetjs.severyn.pro/foundations/order-book/).

## Accessibility

- The book is a table of prices and amounts, from the highest to the lowest price.
- A slider goes through the levels with the arrow keys and says what the order costs. Enter keeps it, Escape lets it go.
- The pause button stops everything that moves by itself.
- The sides are above and below the price: the colours only repeat that.
- With reduced motion rows are at once where they belong.

## Related Components

- [DataGrid](/components/data-grid/): Orders of your own, as a table.
- [NumberStepper](/components/number-stepper/): An amount in steps.
