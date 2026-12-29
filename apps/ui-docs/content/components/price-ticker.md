---
title: PriceTicker
description: "A list of live prices: digits that changed turn and light up, rows overtake each other."
template: reference
status: experimental
related: [components/candle-chart, components/order-book, components/trend-chip]
---

Use it for a handful of prices that change while somebody looks at them. For a long table, use [DataGrid](/components/data-grid/). The behaviour alone, for your own markup: [`@rivetjs/cdk/price-ticker`](site:cdk/foundations/price-ticker/).

## Usage

```tsx
import { PriceTicker } from "@rivetjs/ui/price-ticker";
```

::example{id=price-ticker-basic}

Its rows have the colour of a card, because one passes over another. On anything else, say what it stands on: `--price-ticker-surface`.

## Anatomy

```tsx
<PriceTicker items={items}>
  <PriceTicker.Head>
    <PriceTicker.Label />
    <PriceTicker.PauseButton />
  </PriceTicker.Head>
  <PriceTicker.List>
    {(item) => (
      <PriceTicker.Row item={item()}>
        <PriceTicker.RowWords>
          <PriceTicker.RowName />
          <PriceTicker.RowDescription />
        </PriceTicker.RowWords>
        <PriceTicker.RowLine />
        <PriceTicker.RowNumbers>
          <PriceTicker.RowPrice />
          <PriceTicker.RowChange />
        </PriceTicker.RowNumbers>
      </PriceTicker.Row>
    )}
  </PriceTicker.List>
</PriceTicker>
```

Without children exactly this is drawn. An item:

| Field         | Type                | Description                                          |
| ------------- | ------------------- | ---------------------------------------------------- |
| `id`          | `string`            | Which one it is                                      |
| `name`        | `string`            | What it is                                           |
| `description` | `string`            | Below the name                                       |
| `price`       | `number`            | The price now                                        |
| `open`        | `number`            | What it is compared with                             |
| `history`     | `readonly number[]` | Prices from before, oldest first, for the small line |
| `href`        | `string`            | Makes a link of the row                              |

`open` is what a price is compared with, yesterday's close for example. Prices are plain numbers, not cents.

## Examples

### Controlled

::example{id=price-ticker-controlled}

`isPaused` takes a signal, which the pause button writes too. With `defaultPaused` it begins on hold.

### Links

::example{id=price-ticker-links}

### Languages

::example{id=price-ticker-languages}

### Custom Row

::example{id=price-ticker-custom-row}

`--price-ticker-columns` says how your pieces share the width.

### Custom Layout

::example{id=price-ticker-custom-layout}

### Live prices

::example{id=price-ticker-live}

### Rows that open

::example{id=price-ticker-open}

`onAction` makes a button of every row.

### Prices on request

::example{id=price-ticker-order}

## Customization

### Tailwind CSS

::example{id=price-ticker-custom-styles}

### Global CSS

```css
@layer components {
  .price-ticker {
    --price-ticker-row: 64px;
    --price-ticker-surface: var(--background);
  }

  .price-ticker__name {
    @apply text-sm;
  }
}
```

The variables are set on the root, so give them to `.price-ticker` itself, not to a parent. Only `--price-ticker-columns` may come from a parent.

## Decisions

- Set `items` as often as prices come. A frame writes the newest ones, and off screen, in a hidden tab or while it is paused nothing is written. Then the new prices are simply there.
- First the numbers turn and the small line bends to the new price, then the row leaves for its new place.
- With `sort="move"` a row overtakes another one only when it is clearly ahead, or two equal ones would change places all the time.
- Rows do not move away from under a mouse or a finger.
- The small line gets a new point every `every` milliseconds. In between its last point moves.
- A narrow list leaves the small line out.
- All rows have one height, `--price-ticker-row`: the list places them by `transform`, so a `transform` of yours on a row is not used.
- `every` changes only how fast the small line fills, `onPausedChange` only tells your app: neither can be seen in an example.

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
- `--price-ticker-columns` - The columns of a row, a value of `grid-template-columns`.

### Data Attributes

- `[data-direction="up"]`, `[data-direction="down"]` - On a row.
- `[aria-pressed]` - On the pause button.
- `[data-slot]`: `price-ticker`, `price-ticker-head`, `price-ticker-pause`, `price-ticker-list`, `price-ticker-row`.

## API Reference

See the [full module API](/api/rivetjs/ui/price-ticker/) for every named export and prop type.

| Prop             | Type                                 | Default           | Description                                           |
| ---------------- | ------------------------------------ | ----------------- | ----------------------------------------------------- |
| `items`          | `readonly PriceTickerItem[]`         | required          | See Anatomy                                           |
| `sort`           | `"given" \| "name" \| "move"`        | `"given"`         | `move` begins with what rose most                     |
| `isPaused`       | `boolean \| Signal \| () => boolean` | the button        | Stops all of it. A signal is written too              |
| `defaultPaused`  | `boolean`                            | `false`           | Begins paused                                         |
| `onPausedChange` | `(isPaused: boolean) => void`        | -                 | The button was pressed                                |
| `onAction`       | `(id: string) => void`               | -                 | A row was pressed. Rows with `href` are links instead |
| `every`          | `number`                             | `1000`            | Milliseconds between two points of the small line     |
| `digits`         | `number`                             | `2`               | Digits after the decimal sign                         |
| `currency`       | `string`                             | -                 | ISO 4217 code                                         |
| `locale`         | `string`                             | provider          | Language of the numbers                               |
| `label`          | `Content`                            | -                 | Above the list                                        |
| `labels`         | `Partial<PriceTickerLabels>`         | English           | Every word, see below                                 |
| `children`       | `Content`                            | `Head` and `List` | The layout                                            |

The other props go to the root `div`.

### Parts

Each takes `class`, `style`, `ref` and the attributes of its element. A handler of yours runs before ours, and `event.preventDefault()` in a click handler keeps ours from running.

| Part                         | `children`                                                                                             | Default                             |
| ---------------------------- | ------------------------------------------------------------------------------------------------------ | ----------------------------------- |
| `PriceTicker.Head`           | `Content`                                                                                              | `Label` and `PauseButton`           |
| `PriceTicker.Label`          | `Content`                                                                                              | `label` of the root                 |
| `PriceTicker.PauseButton`    | `Content`, or a function of `{ isPaused() }`                                                           | Two icons                           |
| `PriceTicker.List`           | `(item) => Content`, one row                                                                           | `Row`                               |
| `PriceTicker.Row`            | `Content`, or a function of the state below. It needs `item`. Buttons and links in it keep their press | `RowWords`, `RowLine`, `RowNumbers` |
| `PriceTicker.RowWords`       | `Content`                                                                                              | `RowName` and `RowDescription`      |
| `PriceTicker.RowName`        | `Content`. A link with `href`, a button with `onAction`: then the whole row is its area                | The name                            |
| `PriceTicker.RowDescription` | `Content`                                                                                              | The description                     |
| `PriceTicker.RowLine`        | None, it is drawn while prices come                                                                    | -                                   |
| `PriceTicker.RowNumbers`     | `Content`                                                                                              | `RowPrice` and `RowChange`          |
| `PriceTicker.RowPrice`       | None, its digits turn                                                                                  | -                                   |
| `PriceTicker.RowChange`      | None. `icon` is `Content` or a function of `{ isDown() }`, `null` for none                             | An arrow and the change             |

| State of a row        | Type                        | Description                                        |
| --------------------- | --------------------------- | -------------------------------------------------- |
| `id`, `item()`        | `string`, `PriceTickerItem` | Which one it is                                    |
| `price()`, `change()` | `string`                    | What stands in the row now, once per frame at most |
| `isDown()`            | `boolean`                   | Below `open`                                       |
| `defaultChildren()`   | `Content`                   | What we draw                                       |

### usePriceTicker

For a component of yours inside.

| State or action       | Type                | Description                                        |
| --------------------- | ------------------- | -------------------------------------------------- |
| `order()`             | `readonly string[]` | Ids from top to bottom, once all rows have arrived |
| `isPaused()`          | `boolean`           | Whether it is on hold                              |
| `setPaused(isPaused)` |                     | Holds it, or lets it go on                         |

### Labels

| Label   | Default  |
| ------- | -------- |
| `list`  | "Prices" |
| `pause` | "Pause"  |

## Accessibility

- It is a list. The order in the page follows when the rows have arrived, unless the focus is inside.
- The pause button stops everything that moves by itself.
- Prices are not read out on their own: that would be all the time.
- A sign and an arrow say what the colour says.
- With reduced motion digits and rows change at once.

## Related Components

- [CandleChart](/components/candle-chart/): Shows the row that was pressed.
- [Segment](/components/segment/): Chooses the order.
- [TrendChip](/components/trend-chip/): One change beside a number.
- [AnimatedNumber](/components/animated-number/): One number that changes.
