---
title: CashflowLine
description: "Does the money last until payday? Drag bills to other days and the line of the month answers."
template: reference
status: experimental
related: [components/money-pots, components/scrub-chart, components/transaction-row]
---

Use it to show how a month will go and what can be done about it. For a line of the past nobody can change, use [ScrubChart](/components/scrub-chart/).

## Usage

::example{id=cashflow-line-month}

## Anatomy

```tsx
import { CashflowLine } from "@rivetjs/ui/cashflow-line";

const items = [
  { id: "rent", name: "Rent", amount: -95000, date: "2026-12-15" },
  { id: "salary", name: "Salary", amount: 210000, date: "2026-12-28", isFixed: true },
];

export default () => <CashflowLine start="2026-12-01" today="2026-12-12" balance={182000} daily={1800} items={items} currency="EUR" />;
```

Dates are ISO dates without a time, so every time zone sees the same month. `balance` is what there is before `start`.

## Examples

### Spend less a day

::example{id=cashflow-line-less}

`daily` is live: the line goes to the new one from where it is.

### Help from savings

::example{id=cashflow-line-savings}

Another `balance` does the same.

## Decisions

- What is on or before `today` only counts. It does not stand on the line any more, and nothing can be moved to a day that is over.
- A bill sticks to whole days. The finger moves freely, the line and the words follow the day.
- Bills stand in a row under the line, never on it. Those that would touch stand on top of each other.
- What was is a full line, what is to come is dotted. The dot between them is today.
- The line never swings past a day: it shows no money that was never there.
- `isFixed` is for what others decide, a salary.

## With other components

- [MoneyPots](/components/money-pots/): Where the missing money comes from.
- [Slider](/components/slider/): What an ordinary day costs.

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
- `[data-slot]`: `cashflow-line`, `cashflow-line-head`, `cashflow-line-headline`, `cashflow-line-lowest`, `cashflow-line-field`, `cashflow-line-item`.

## API Reference

See the [full module API](/api/rivetjs/ui/cashflow-line/) for every named export and prop type.

| Prop         | Type                                 | Default  | Description                                                                      |
| ------------ | ------------------------------------ | -------- | -------------------------------------------------------------------------------- |
| `start`      | `string`                             | required | First day shown, ISO date                                                        |
| `today`      | `string`                             | required | ISO date                                                                         |
| `balance`    | `number`                             | required | What there is before the first day                                               |
| `items`      | `readonly CashflowItem[]`            | required | `{ id, name, amount, date, icon?, isFixed? }`. Which ones there are is read once |
| `days`       | `number`                             | `31`     | How many days are shown                                                          |
| `daily`      | `number`                             | `0`      | What an ordinary day costs                                                       |
| `onMove`     | `(id: string, date: string) => void` | -        | A bill was let go on another day, or moved with a key                            |
| `currency`   | `string`                             | `"USD"`  | ISO 4217 code                                                                    |
| `locale`     | `string`                             | provider | Language of the numbers                                                          |
| `isDisabled` | `boolean`                            | `false`  | Bills stay where they are                                                        |
| `isSilent`   | `boolean`                            | `false`  | No ticks in the hand                                                             |
| `labels`     | `Partial<CashflowLineLabels>`        | English  | `enough`, `out`, `lowest`, `today`, `line`, `item`                               |

The other props go to the root `div`. For your own markup, use [`attachCashflowLine`](https://cdk.rivetjs.severyn.pro/foundations/cashflow-line/).

## Accessibility

- A bill is a slider named after itself. It says its day and, when the money runs out, on which day.
- Arrow keys move it by a day, Page Up and Page Down by a week, Home and End to the ends.
- The line itself is read with a second slider, day by day.
- The colour below zero repeats what the headline says.
- With reduced motion the line changes at once.

## Related Components

- [ScrubChart](/components/scrub-chart/): Read a line, compare two points.
- [Chart](/components/chart/): Lines without any script.
