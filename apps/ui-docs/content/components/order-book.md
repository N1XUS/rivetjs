---
title: OrderBook
description: "What is for sale and what is wanted around a price, live. Slide over it to see what an order that deep costs."
template: reference
status: experimental
related: [components/candle-chart, components/price-ticker, components/number-stepper]
---

Use it beside a form that buys or sells, so that people see what their order does to the price. The behaviour alone, for your own markup: [`@rivetjs/cdk/order-book`](site:cdk/foundations/order-book/).

## Usage

```tsx
import { OrderBook } from "@rivetjs/ui/order-book";
```

::example{id=order-book-basic}

## Anatomy

```tsx
<OrderBook asks={asks} bids={bids} currency="EUR" label="Fern & Co">
  <OrderBook.Head>
    <OrderBook.Label />
    <OrderBook.PauseButton />
  </OrderBook.Head>
  <OrderBook.Ladder>
    <OrderBook.Titles />
    <OrderBook.Levels side="ask">
      {(row) => (
        <OrderBook.Row row={row()}>
          <OrderBook.RowBar />
          <OrderBook.RowPrice />
          <OrderBook.RowAmount />
        </OrderBook.Row>
      )}
    </OrderBook.Levels>
    <OrderBook.Middle />
    <OrderBook.Levels side="bid" />
  </OrderBook.Ladder>
</OrderBook>
```

Without children all of it is there. A ladder with children of yours needs both `Levels`, with or without a function in them. Keep `Titles` as its first part: nobody sees it, and a screen reader takes the names of the columns from it.

Both sides begin with the best price. Prices are plain numbers, not cents.

## Examples

### An order that eats

::example{id=order-book-live}

### Small amounts

::example{id=order-book-digits}

`digits` are those of a price, `amountDigits` those of an amount. Without `amountDigits` an amount has as many as it needs.

### Another language

::example{id=order-book-languages}

### Read it outside

::example{id=order-book-reading}

### Custom Row

::example{id=order-book-custom-row}

What stands in a row needs `role="cell"`, because the book is a table. A button in it keeps its press.

### Custom Layout

::example{id=order-book-custom-layout}

### Marks the order of a form

::example{id=order-book-form}

`order` marks the levels an order would take. `onPick` gives the amount of a pressed level back to the form.

### Controlled, beside its chart

::example{id=order-book-market}

Ten changes a second, and one signal that stops them.

## Customization

### Tailwind CSS

::example{id=order-book-custom-styles}

### Global CSS

```css
@layer components {
  .order-book {
    --order-book-up: var(--accent);
    --order-book-down: var(--muted);
  }

  .order-book__bar {
    @apply rounded-none;
  }
}
```

The variables are set on the root, so give them to `.order-book` itself, not to a parent. The height of the rows is `rowHeight`, because the book counts with it.

## Decisions

- A row belongs to a price. When a level is eaten it goes, and the others move up.
- The bar is how much there is up to that level, the number what there is on it.
- An order costs every level at its own price, not all of it at the best one.
- Set `asks` and `bids` as often as they change. A frame shows the newest ones, and off screen or in a hidden tab nothing is written.
- A size rolls to its new number, unless it changes all the time: then it is only written, so that it can be read.
- A finger that rests a moment slides over the levels, a quick one scrolls the page. A press keeps a level, another press lets it go.
- `isSilent` turns off the ticks in the hand, which only a phone has.

## Styling Reference

### CSS Classes

- `.order-book` - The root.
- `.order-book__head`, `.order-book__label`, `.order-book__pause` - Above the book.
- `.order-book__body`, `.order-book__ladder`, `.order-book__row`, `.order-book__bar`, `.order-book__price`, `.order-book__amount`, `.order-book__number` - The levels.
- `.order-book__middle`, `.order-book__middle-content`, `.order-book__now`, `.order-book__words` - Between the sides.
- `.order-book__input` - The slider for keys.

### CSS Variables

- `--order-book-up`, `--order-book-down` - Colours of the sides.
- `--order-book-row`, `--order-book-middle` - Written by the book, from `rowHeight` and `middleHeight`.

### Data Attributes

- `[data-ordering]` - On the root while an order is marked.
- `[data-side="ask"]`, `[data-side="bid"]`, `[data-reached]` - On a row.
- `[data-slot]`: `order-book`, `order-book-head`, `order-book-pause`, `order-book-ladder`, `order-book-row`.

## API Reference

See the [full module API](/api/rivetjs/ui/order-book/) for every named export and prop type.

| Prop                          | Type                                          | Default           | Description                                       |
| ----------------------------- | --------------------------------------------- | ----------------- | ------------------------------------------------- |
| `asks`                        | `readonly BookLevel[]`                        | required          | `{ price, amount }`, best price first             |
| `bids`                        | `readonly BookLevel[]`                        | required          | The same for who buys                             |
| `levels`                      | `number`                                      | `6`               | Rows on each side. Read once                      |
| `order`                       | `{ side: "buy" \| "sell"; amount: number }`   | -                 | An order that is filled in somewhere else         |
| `onOrderChange`               | `(order: BookOrder \| null) => void`          | -                 | The order under the mouse, the finger or the keys |
| `onPick`                      | `(order: BookOrder) => void`                  | -                 | A level was pressed or chosen with Enter          |
| `isPaused`                    | `boolean \| Signal<boolean> \| () => boolean` | the button        | Stops all of it. A signal is written too          |
| `defaultPaused`               | `boolean`                                     | `false`           | Paused at first                                   |
| `onPausedChange`              | `(isPaused: boolean) => void`                 | -                 | The button was pressed                            |
| `digits`                      | `number`                                      | `2`               | Digits after the decimal sign of a price          |
| `amountDigits`                | `number`                                      | as many as it has | The same for an amount                            |
| `formatPrice`, `formatAmount` | `(value: number) => string`                   | -                 | Another way to write them                         |
| `rowHeight`, `middleHeight`   | `number`                                      | `25`, `50`        | Pixels of a row, and between the sides            |
| `currency`                    | `string`                                      | -                 | ISO 4217 code of what an order costs              |
| `locale`                      | `string`                                      | provider          | Language of the numbers                           |
| `label`                       | `Content`                                     | -                 | Above the book                                    |
| `isSilent`                    | `boolean`                                     | `false`           | No ticks in the hand                              |
| `labels`                      | `Partial<OrderBookLabels>`                    | English           | Every word, see below                             |
| `children`                    | `Content`                                     | the parts         | The layout                                        |

The other props go to the root `div`.

### Parts

Each takes `class`, `style`, `ref` and the attributes of its element. The small pieces take no children: the book writes their text.

| Part                    | `children`                                                                                             | Default                                |
| ----------------------- | ------------------------------------------------------------------------------------------------------ | -------------------------------------- |
| `OrderBook.Head`        | `Content`                                                                                              | `Label`, `PauseButton`                 |
| `OrderBook.Label`       | `Content`                                                                                              | `label`                                |
| `OrderBook.PauseButton` | `Content`, or `({ isPaused() }) => Content`                                                            | Two icons that change places           |
| `OrderBook.Ladder`      | `Content`, in the order it is read                                                                     | `Titles`, `Levels`, `Middle`, `Levels` |
| `OrderBook.Titles`      | `Content`: more columns, read out only                                                                 | Price and amount                       |
| `OrderBook.Levels`      | `(row) => Content`: a `Row` for each. It needs `side`, `"ask"` or `"bid"`, and draws no element itself | `Row`                                  |
| `OrderBook.Row`         | `Content`, or a function of the state below. It needs `row`                                            | `RowBar`, `RowPrice`, `RowAmount`      |
| `OrderBook.Middle`      | `Content`, or `({ price(), gap(), order() }) => Content`                                               | `MiddlePrice`, `MiddleWords`           |

| State of a row                   | Type      | Description                                              |
| -------------------------------- | --------- | -------------------------------------------------------- |
| `row()`                          | `BookRow` | Its numbers: `side`, `index`, `price`, `amount`, `total` |
| `price()`, `amount()`, `total()` | `string`  | As they are written. `total` is what there is up to here |
| `share()`                        | `number`  | `total` as a part of the deeper side, 0 to 1             |
| `isReached()`                    | `boolean` | The marked order takes it                                |
| `pick()`                         |           | Keeps the order down to this level, or lets it go again  |
| `defaultChildren()`              | `Content` | Our drawing                                              |

### useOrderBook

For a component of yours inside.

| State or action                     | Type                | Description                                           |
| ----------------------------------- | ------------------- | ----------------------------------------------------- |
| `order()`                           | `BookOrder \| null` | What is marked: under the finger, pressed, or `order` |
| `middle()`, `gap()`                 | `number`            | Between the best prices                               |
| `isPaused()`, `setPaused(isPaused)` | `boolean`           |                                                       |

### Labels

| Label                                     | Default                                             |
| ----------------------------------------- | --------------------------------------------------- |
| `book`, `price`, `amount`                 | "Order book", "Price", "Amount"                     |
| `depth`                                   | "Depth of an order"                                 |
| `gap(gap)`                                | "Gap 0.02"                                          |
| `buy(amount, cost)`, `sell(amount, cost)` | "Buy 160 for €16,198.40", "Sell 160 for €16,195.20" |
| `pause`                                   | "Pause"                                             |

## Accessibility

- The book is a table of prices and amounts, from the highest to the lowest price.
- A slider goes through the levels with the arrow keys and says what the order costs. Enter keeps it, Escape lets it go.
- The pause button stops everything that moves by itself.
- The sides are above and below the price: the colours only repeat that.
- With reduced motion rows are at once where they belong.

## Related Components

- [CandleChart](/components/candle-chart/): The price over time.
- [NumberStepper](/components/number-stepper/): How much to buy.
- [DataGrid](/components/data-grid/): Orders of your own, as a table.
