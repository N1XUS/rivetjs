---
title: CashflowLine
description: "Does the money last until payday? Drag bills to other days and the line of the month answers."
template: reference
status: experimental
related: [components/money-pots, components/scrub-chart, components/transaction-row]
---

Use it to show how a month will go and what can be done about it. For a line of the past nobody can change, use [ScrubChart](/components/scrub-chart/). The behaviour alone, for your own markup: [`@rivetjs/cdk/cashflow-line`](site:cdk/foundations/cashflow-line/).

## Usage

```tsx
import { CashflowLine } from "@rivetjs/ui/cashflow-line";
```

::example{id=cashflow-line-month}

## Anatomy

```tsx
<CashflowLine start="2026-12-01" today="2026-12-12" balance={182000} daily={1800} items={items}>
  <CashflowLine.Head>
    <CashflowLine.Headline />
    <CashflowLine.Lowest />
  </CashflowLine.Head>
  <CashflowLine.Field>
    <CashflowLine.Items>
      {(item) => (
        <CashflowLine.Item item={item()}>
          <CashflowLine.Coin>{item().icon}</CashflowLine.Coin>
        </CashflowLine.Item>
      )}
    </CashflowLine.Items>
    <CashflowLine.Ticks />
    <CashflowLine.Tip />
  </CashflowLine.Field>
</CashflowLine>
```

Without children all of it is drawn. An item:

| Field     | Type      | Description                                                  |
| --------- | --------- | ------------------------------------------------------------ |
| `id`      | `string`  | Its name for `onMove`                                        |
| `name`    | `string`  | Said by a screen reader                                      |
| `amount`  | `number`  | In the smallest unit. A bill is negative, pay is positive    |
| `date`    | `string`  | ISO date without a time: every time zone sees the same month |
| `icon`    | `Content` | 18 px. Without it the first letter of the name               |
| `isFixed` | `boolean` | It cannot be moved: a salary                                 |

`balance` is what there is before `start`. Every prop is live: another `start` shows another month.

## Examples

### Disabled

::example{id=cashflow-line-disabled}

### Controlled

::example{id=cashflow-line-controlled}

A bill that was dragged stays there. Write its new date into your items from `onMove`, then they and the line agree, and another date moves it back.

### Languages

::example{id=cashflow-line-languages}

`days` is the length of the line. `formatDate` gets an ISO date, `formatAmount` the smallest unit.

### Custom Bill

::example{id=cashflow-line-custom-item}

`onPress` is a press without a drag, or Enter. The coin is 36 px: one much larger covers the line.

### Custom Bubble

::example{id=cashflow-line-custom-tip}

It is kept inside the field whatever its size.

### Custom Layout

::example{id=cashflow-line-custom-layout}

`useCashflowLine` gives the plan to a component inside, `onPlanChange` to the app.

### Spend less a day

::example{id=cashflow-line-less}

### Help from savings

::example{id=cashflow-line-savings}

## Customization

### Tailwind CSS

::example{id=cashflow-line-custom-styles}

### Global CSS

```css
@layer components {
  .cashflow-line {
    --cashflow-line-surface: var(--background);
    --cashflow-line-edge: 0px;
  }

  .cashflow-line__coin {
    @apply rounded-lg;
  }
}
```

The variables are set on the root, so give them to `.cashflow-line` itself, not to a parent.

## Decisions

- What is on or before `today` only counts. It does not stand on the line any more, and nothing can be moved to a day that is over.
- A bill sticks to whole days. The finger moves freely, the line and the words follow the day.
- Bills stand in a row under the line, never on it. Those that would touch stand on top of each other.
- What was is a full line, what is to come is dotted. The dot between them is today.
- The line never swings past a day: it shows no money that was never there.
- The field is 320 px high: three bills on top of each other fit under the line.
- `isSilent` turns off the ticks in the hand, which only a phone has.

## Styling Reference

### CSS Classes

- `.cashflow-line` - The root.
- `.cashflow-line__head`, `.cashflow-line__headline`, `.cashflow-line__lowest` - The words above.
- `.cashflow-line__field`, `.cashflow-line__drawing`, `.cashflow-line__past`, `.cashflow-line__line`, `.cashflow-line__under`, `.cashflow-line__hole`, `.cashflow-line__zero`, `.cashflow-line__zero-label`, `.cashflow-line__today`, `.cashflow-line__tick` - The picture.
- `.cashflow-line__item`, `.cashflow-line__coin`, `.cashflow-line__stem` - The bills.
- `.cashflow-line__plot`, `.cashflow-line__mark`, `.cashflow-line__dot`, `.cashflow-line__input`, `.cashflow-line__tip` - Reading the line.

### CSS Variables

- `--cashflow-line-surface` - What it stands on. Set it when that is not `--surface`.
- `--cashflow-line-bad` - Below zero.
- `--cashflow-line-edge` - How far the bubble may stand out at the sides.

### Data Attributes

- `[data-out="true"]` - On the root: the money runs out.
- `[data-dragging]`, `[data-income]` - On an item.
- `[data-slot]`: `cashflow-line`, `cashflow-line-head`, `cashflow-line-headline`, `cashflow-line-lowest`, `cashflow-line-field`, `cashflow-line-item`, `cashflow-line-tip`.

## API Reference

See the [full module API](/api/rivetjs/ui/cashflow-line/) for every named export and prop type.

### CashflowLine

| Prop           | Type                                 | Default   | Description                                                      |
| -------------- | ------------------------------------ | --------- | ---------------------------------------------------------------- |
| `start`        | `string`                             | required  | First day shown, ISO date                                        |
| `today`        | `string`                             | required  | ISO date                                                         |
| `balance`      | `number`                             | required  | What there is before the first day                               |
| `items`        | `readonly CashflowItem[]`            | required  | Bills and pay                                                    |
| `days`         | `number`                             | `31`      | How many days are shown                                          |
| `daily`        | `number`                             | `0`       | What an ordinary day costs                                       |
| `onMove`       | `(id: string, date: string) => void` | -         | A bill was let go on another day, or moved with a key            |
| `onPlanChange` | `(plan: CashflowLinePlan) => void`   | -         | The month came out differently, also while a bill is in the hand |
| `currency`     | `string`                             | `"USD"`   | ISO 4217 code                                                    |
| `locale`       | `string`                             | provider  | Language of numbers and dates                                    |
| `formatAmount` | `(amount: number) => string`         | -         | Another way to write an amount                                   |
| `formatDate`   | `(date, size) => string`             | -         | Another way to write a day. `size` is `"short"` below the line   |
| `isDisabled`   | `boolean`                            | `false`   | Bills stay where they are                                        |
| `isSilent`     | `boolean`                            | `false`   | No ticks in the hand                                             |
| `labels`       | `Partial<CashflowLineLabels>`        | English   | Every word, see below                                            |
| `children`     | `Content`                            | the parts | The layout                                                       |

The other props go to the root `div`.

### Parts

Each takes `class`, `style`, `ref` and the attributes of its element, `Items` and `Ticks` only `children`.

| Part                    | `children`                                                   | Default                                          |
| ----------------------- | ------------------------------------------------------------ | ------------------------------------------------ |
| `CashflowLine.Head`     | `Content`                                                    | `Headline` and `Lowest`                          |
| `CashflowLine.Headline` | `Content`, or a function of what the hook gives              | Whether the money is enough                      |
| `CashflowLine.Lowest`   | The same                                                     | The day with the least money                     |
| `CashflowLine.Field`    | `Content` on top of the line                                 | `Items`, `Ticks` and `Tip`                       |
| `CashflowLine.Items`    | `(item: () => CashflowItem) => Content`                      | An `Item` each                                   |
| `CashflowLine.Item`     | `Content`, or a function of the state below. It needs `item` | A `Coin` with the icon                           |
| `CashflowLine.Coin`     | `Content`                                                    | -                                                |
| `CashflowLine.Ticks`    | `(tick) => Content` with `date`, `text`, `isToday`           | Today and every seventh day                      |
| `CashflowLine.Tip`      | `Content`, or a function of the state below                  | Balance and day, or the day and amount of a bill |

`Item` also takes `onPress`.

| State of `Item`     | Type      | Description                           |
| ------------------- | --------- | ------------------------------------- |
| `id`                | `string`  | Of the item                           |
| `date()`, `day()`   | `string`  | Where it is: ISO date, and as written |
| `isDragging()`      | `boolean` | It is in the hand                     |
| `defaultChildren()` | `Content` | The coin as we draw it                |

| State of `Tip`    | Type                        | Description               |
| ----------------- | --------------------------- | ------------------------- |
| `date()`, `day()` | `string`                    | ISO date, and as written  |
| `balance()`       | `string`                    | At the end of that day    |
| `items()`         | `readonly CashflowItem[]`   | Bills and pay of that day |
| `dragged()`       | `CashflowItem \| undefined` | The one in the hand       |

### useCashflowLine

| State                    | Type                     | Description                                                                     |
| ------------------------ | ------------------------ | ------------------------------------------------------------------------------- |
| `plan()`                 | `CashflowLinePlan`       | `{ balances, lowest: { date, balance }, outOn }`, `outOn` only when it runs out |
| `dates()`                | `Record<string, string>` | The date of every item, by id                                                   |
| `headline()`, `lowest()` | `string`                 | The words above                                                                 |

### Labels

| Label                 | Default                         |
| --------------------- | ------------------------------- |
| `enough(day)`         | "You make it to December 31"    |
| `out(day)`            | "You run out on December 23"    |
| `lowest(amount, day)` | "Lowest on December 27: €92.00" |
| `today`               | "Today"                         |
| `line`                | "Balance by day"                |
| `item(name, amount)`  | "Rent, -€950.00"                |

## Accessibility

- A bill is a slider named after itself. It says its day and, when the money runs out, on which day.
- With `onPress` a fixed bill is a button. Enter and Space press.
- Arrow keys move it by a day, Shift with an arrow, Page Up and Page Down by a week, Home and End to the ends.
- The line itself is read with a second slider, day by day.
- The colour below zero repeats what the headline says.
- With reduced motion the line changes at once.

## Related Components

- [MoneyPots](/components/money-pots/): Where the missing money comes from.
- [ScrubChart](/components/scrub-chart/): Read a line, compare two points.
- [Chart](/components/chart/): Lines without any script.
