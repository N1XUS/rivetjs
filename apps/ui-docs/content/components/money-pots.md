---
title: MoneyPots
description: "Savings as glasses of water: a drop of money is pulled out of one and falls into another."
template: reference
status: experimental
related: [components/cashflow-line, components/transaction-row, components/slider, components/meter]
---

Use it to move money between a few places of one person: savings goals, envelopes, sub-accounts. Three pots fit on a phone.

## Usage

::example{id=money-pots-savings}

## Anatomy

```tsx
import { MoneyPots } from "@rivetjs/ui/money-pots";

const pots = [
  { id: "daily", name: "Everyday", amount: 74000 },
  { id: "trip", name: "Lisbon", amount: 28000, goal: 90000 },
];

export default () => <MoneyPots pots={pots} currency="EUR" onMove={(from, to, amount) => {}} />;
```

Amounts are whole numbers of the smallest unit, `74000` is €740. Pass new `pots` after a move, or leave them: a drop that landed stays where it is.

## Examples

### The bank answers

::example{id=money-pots-bank}

`onMove` may return a promise. The pots wait for it, and when it is rejected the drop flies back.

### With a list of moves

::example{id=money-pots-goal}

Every move is also a row below.

### Help from savings

::example{id=cashflow-line-savings}

## Decisions

- A drop is in no pot while it is held. It always lands somewhere: in another pot, or back in its own.
- A pot with less than one drop gives what it has. An empty one says so.
- The line at the sides is the goal. Past it the water rises only a little, and a check stands beside the name.
- A pot without a goal is measured against all the money there was at the start.
- Pulled sideways or after a short rest of the finger; a quick movement up or down scrolls the page.

## With other components

- [CashflowLine](/components/cashflow-line/): Fill a hole in the month from savings.
- [TransactionRow](/components/transaction-row/): What was moved, as a list.

## Styling Reference

### CSS Classes

- `.money-pots` - The root.
- `.money-pots__hint` - The words above.
- `.money-pots__pots`, `.money-pots__pot`, `.money-pots__tank`, `.money-pots__water`, `.money-pots__canvas`, `.money-pots__goal` - The pots.
- `.money-pots__name`, `.money-pots__word`, `.money-pots__check`, `.money-pots__amount`, `.money-pots__of` - The words below a pot.
- `.money-pots__drop`, `.money-pots__body`, `.money-pots__carried` - The drop.
- `.money-pots__drops`, `.money-pots__size` - The size of a drop.

### CSS Variables

- `--money-pots-height` - Height of a pot.

### Data Attributes

- `[data-held]`, `[data-falling]` - On the root while a drop is held or falls.
- `[data-over]`, `[data-done]`, `[data-waiting]` - On a pot: under the drop, goal reached, `onMove` is running.
- `[data-slot]`: `money-pots`, `money-pots-hint`, `money-pots-pots`, `money-pots-pot`, `money-pots-drops`, `money-pots-size`, `money-pots-status`.

## API Reference

See the [full module API](/api/rivetjs/ui/money-pots/) for every named export and prop type.

| Prop            | Type                                    | Default               | Description                                                              |
| --------------- | --------------------------------------- | --------------------- | ------------------------------------------------------------------------ |
| `pots`          | `readonly MoneyPot[]`                   | required              | `{ id, name, amount, goal?, color? }`. Which ones there are is read once |
| `amounts`       | `readonly number[]`                     | `[2000, 5000, 10000]` | Sizes of a drop. One entry: nothing to choose                            |
| `defaultAmount` | `number`                                | the middle one        | The size at the start                                                    |
| `onMove`        | `(from, to, amount) => void \| Promise` | -                     | The drop fell into another pot                                           |
| `currency`      | `string`                                | `"USD"`               | ISO 4217 code                                                            |
| `locale`        | `string`                                | provider              | Language of the numbers                                                  |
| `isDisabled`    | `boolean`                               | `false`               | Nothing can be moved                                                     |
| `isSilent`      | `boolean`                               | `false`               | No ticks in the hand                                                     |
| `labels`        | `Partial<MoneyPotsLabels>`              | English               | `hint`, `lifted`, `moved`, `failed` and more                             |

The other props go to the root `div`. For your own markup, use [`attachMoneyPots`](https://cdk.rivetjs.severyn.pro/foundations/money-pots/).

## Accessibility

- A pot is a button that says its name, amount and goal. Press one and then another to move a drop.
- Escape puts the drop back.
- A live region says what was taken, moved, returned or refused, once.
- With reduced motion the amounts and levels are simply there.

## Related Components

- [Meter](/components/meter/): One amount against its goal, nothing to move.
- [Slider](/components/slider/): One value.
