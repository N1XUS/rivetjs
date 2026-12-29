---
title: MoneyPots
description: "Savings as glasses of water: a drop of money is pulled out of one and falls into another."
template: reference
status: experimental
related: [components/cashflow-line, components/transaction-row, components/slider, components/meter]
---

Use it to move money between a few places of one person: savings goals, envelopes, sub-accounts. Three pots fit on a phone. The behaviour alone, for your own markup: [`@rivetjs/cdk/money-pots`](site:cdk/foundations/money-pots/).

## Usage

```tsx
import { MoneyPots } from "@rivetjs/ui/money-pots";
```

::example{id=money-pots-basic}

## Anatomy

```tsx
import { MoneyPots } from "@rivetjs/ui/money-pots";

const pots = [
  { id: "daily", name: "Everyday", amount: 74000 },
  { id: "trip", name: "Lisbon", amount: 28000, goal: 90000 },
];

export default () => (
  <MoneyPots pots={pots} currency="EUR">
    <MoneyPots.Hint />
    <MoneyPots.Pots>
      {(pot) => (
        <MoneyPots.Pot pot={pot()}>
          <MoneyPots.Tank />
          <MoneyPots.PotName />
          <MoneyPots.PotAmount />
          <MoneyPots.PotGoal />
        </MoneyPots.Pot>
      )}
    </MoneyPots.Pots>
    <MoneyPots.Drops>{(amount) => <MoneyPots.Drop amount={amount()} />}</MoneyPots.Drops>
  </MoneyPots>
);
```

Without children this is what it draws; `Drops` only when there is more than one size. Amounts are whole numbers of the smallest unit, `74000` is €740. Pass new `pots` after a move, or leave them: a drop that landed stays where it is.

| Field of a pot | Type     | Description                                         |
| -------------- | -------- | --------------------------------------------------- |
| `id`           | `string` | What `onMove` gets                                  |
| `name`         | `string` | Below the glass, and spoken                         |
| `amount`       | `number` | What is in it, in the smallest unit                 |
| `goal`         | `number` | Its line in the glass. Optional                     |
| `color`        | `string` | Of the water. Default: the next color of the charts |

## Examples

### Disabled

::example{id=money-pots-disabled}

### Controlled

::example{id=money-pots-controlled}

### Pots That Come and Go

::example{id=money-pots-changing}

### Own Amount

::example{id=money-pots-own-amount}

Give `amount` a signal and leave out `Drops`.

### Languages

::example{id=money-pots-languages}

### Another unit

::example{id=money-pots-units}

### Custom Pot

::example{id=money-pots-custom-pot}

What stands in `Tank` stays while the water moves.

### Custom Layout

::example{id=money-pots-custom-layout}

`move()` answers `true` when the money has arrived and `onMove` agreed.

### Savings Goals

::example{id=money-pots-savings}

### The Bank Answers

::example{id=money-pots-bank}

`onMove` may return a promise. The pots wait for it, and when it is rejected the drop flies back.

### With a List of Moves

::example{id=money-pots-goal}

### Help From Savings

::example{id=cashflow-line-savings}

## Customization

### Tailwind CSS

::example{id=money-pots-custom-styles}

### Global CSS

```css
@layer components {
  .money-pots {
    --money-pots-height: 160px;
  }

  .money-pots__tank {
    @apply rounded-xl;
  }
}
```

The variable is set on the root, so give it to `.money-pots` itself, not to a parent.

## Decisions

- A drop is in no pot while it is held. It always lands somewhere: in another pot, or back in its own.
- A pot with less than one drop gives what it has. An empty one says so.
- The line at the sides is the goal. Past it the water rises only a little, and a check stands beside the name.
- A pot without a goal is measured against all the money there is in `pots`.
- Pulled sideways or after a short rest of the finger; a quick movement up or down scrolls the page.
- A pot that goes away while a drop of it is in the air takes the drop with it.
- `move()` is one move, not two presses: `onEvent` tells `move`, and no `lift` before it.
- `isSilent` turns off the short ticks a phone gives, `onEvent` and `onAmountChange` only tell your app: they cannot be seen in an example.

## Styling Reference

### CSS Classes

- `.money-pots` - The root.
- `.money-pots__hint` - The words above.
- `.money-pots__pots`, `.money-pots__pot`, `.money-pots__tank`, `.money-pots__water`, `.money-pots__canvas`, `.money-pots__goal`, `.money-pots__inside` - The pots; `__inside` holds what you put into a glass.
- `.money-pots__name`, `.money-pots__word`, `.money-pots__check`, `.money-pots__amount`, `.money-pots__of` - The words below a pot.
- `.money-pots__drop`, `.money-pots__body`, `.money-pots__carried` - The drop.
- `.money-pots__drops`, `.money-pots__size` - The size of a drop.

### CSS Variables

- `--money-pots-height` - Height of a glass. Default `212px`.

### Data Attributes

- `[data-disabled]` - On the root with `isDisabled`.
- `[data-held]`, `[data-falling]` - On the root while a drop is held or falls.
- `[data-over]`, `[data-done]`, `[data-waiting]` - On a pot: under the drop, goal reached, `onMove` is running.
- `aria-pressed="true"` - On the pot a drop was taken from, and on the chosen size.
- `[data-slot]`: `money-pots`, `money-pots-hint`, `money-pots-pots`, `money-pots-pot`, `money-pots-drops`, `money-pots-size`, `money-pots-status`.

## API Reference

See the [full module API](/api/rivetjs/ui/money-pots/) for every named export and prop type.

| Prop             | Type                                    | Default                  | Description                                                                         |
| ---------------- | --------------------------------------- | ------------------------ | ----------------------------------------------------------------------------------- |
| `pots`           | `readonly MoneyPot[]`                   | required                 | The pots in their order. Which ones there are may change                            |
| `amounts`        | `readonly number[]`                     | `[2000, 5000, 10000]`    | Sizes of a drop. One entry: nothing to choose                                       |
| `amount`         | `number \| Signal \| () => number`      | -                        | The size now, for a choice of your own. A signal is written too                     |
| `defaultAmount`  | `number`                                | the middle one           | The size at the start                                                               |
| `onAmountChange` | `(amount: number) => void`              | -                        | Another size was chosen                                                             |
| `onMove`         | `(from, to, amount) => void \| Promise` | -                        | The drop fell into another pot                                                      |
| `onEvent`        | `(event: MoneyPotsEvent) => void`       | -                        | `type` is `lift`, `move`, `return`, `refuse` or `fail`, with `from`, `to`, `amount` |
| `currency`       | `string`                                | `"USD"`                  | ISO 4217 code                                                                       |
| `locale`         | `string`                                | provider                 | Language of the numbers                                                             |
| `formatAmount`   | `(amount: number) => string`            | currency, no empty cents | Every amount as text                                                                |
| `children`       | `Content`                               | all parts                | The layout                                                                          |
| `isDisabled`     | `boolean`                               | `false`                  | Nothing can be moved                                                                |
| `isSilent`       | `boolean`                               | `false`                  | No ticks in the hand                                                                |
| `labels`         | `Partial<MoneyPotsLabels>`              | English                  | Every word, see below                                                               |

The other props go to the root `div`.

### Parts

Each takes `class`, `style`, `ref` and the attributes of its element. A handler of yours runs before ours, and `event.preventDefault()` in a click or key handler keeps ours from running. To keep a drag from starting, use `isDisabled`, or `disabled` on one `Pot`.

| Part                  | `children`                                                                                     | Default                                   |
| --------------------- | ---------------------------------------------------------------------------------------------- | ----------------------------------------- |
| `MoneyPots.Hint`      | `Content`                                                                                      | `labels.hint`, then what happened last    |
| `MoneyPots.Pots`      | `(pot) => Content`, one pot                                                                    | `Pot`                                     |
| `MoneyPots.Pot`       | `Content`, or a function of the state below. It needs `pot`. No controls in it: it is a button | `Tank`, `PotName`, `PotAmount`, `PotGoal` |
| `MoneyPots.Tank`      | `Content` that stands in the water. Presses on it belong to the pot                            | -                                         |
| `MoneyPots.PotName`   | `Content`. `icon` stands beside it at the goal, `null` for none                                | The name, and a check                     |
| `MoneyPots.PotAmount` | None, its digits roll                                                                          | -                                         |
| `MoneyPots.PotGoal`   | `Content`                                                                                      | "of $900"                                 |
| `MoneyPots.Drops`     | `(amount) => Content`, one size                                                                | `Drop`                                    |
| `MoneyPots.Drop`      | `Content`. It needs `amount`                                                                   | The amount                                |

| State of a pot        | Type                  | Description                                                    |
| --------------------- | --------------------- | -------------------------------------------------------------- |
| `id`, `name()`        | `string`              | Which one it is                                                |
| `amount()`, `value()` | `string`, `number`    | What is in it: as text, and in the smallest unit               |
| `goal()`              | `string \| undefined` | Its goal as text                                               |
| `share()`             | `number`              | How far it is to the goal, 0 to 1. Without one: part of it all |
| `isDone()`            | `boolean`             | The goal is reached                                            |
| `isHeld()`            | `boolean`             | A drop of it is in the air                                     |
| `isWaiting()`         | `boolean`             | `onMove` has not answered yet                                  |
| `choose()`            |                       | Takes a drop, or lets the one in the air fall into it          |
| `defaultChildren()`   | `Content`             | What we draw                                                   |

### useMoneyPots

For a component of yours inside.

| State or action           | Type               | Description                                                                                |
| ------------------------- | ------------------ | ------------------------------------------------------------------------------------------ |
| `amount(id)`              | `number`           | What is in this pot now                                                                    |
| `held()`                  | `string \| null`   | The pot a drop was taken from                                                              |
| `message()`               | `string`           | What happened last, in words                                                               |
| `choose(id)`              |                    | Takes a drop out of this pot, or lets the one in the air fall into it                      |
| `move(from, to, amount?)` | `Promise<boolean>` | Moves money. `false`: a pot was empty or disabled, somebody took the drop, `onMove` failed |

### Labels

| Label                      | Default                                      |
| -------------------------- | -------------------------------------------- |
| `pots`                     | "Pots"                                       |
| `drops`                    | "Size of a drop"                             |
| `hint`                     | "Drag a drop, or press two pots"             |
| `goal(goal)`               | "of $900"                                    |
| `pot(name, amount, goal?)` | "Lisbon, $280 of $900"                       |
| `lifted(from, amount)`     | "$50 from Everyday. Where to?"               |
| `moved(from, to, amount)`  | "$50 from Everyday to Lisbon"                |
| `returned(from, amount)`   | "$50 back in Everyday"                       |
| `empty(from)`              | "Everyday is empty"                          |
| `failed(from, to, amount)` | "That did not work. $50 is back in Everyday" |

## Accessibility

- A pot is a button that says its name, amount and goal. Press one and then another to move a drop.
- Escape puts the drop back.
- A live region says what was taken, moved, returned or refused, once.
- With reduced motion the amounts and levels are simply there.

## Related Components

- [CashflowLine](/components/cashflow-line/): Fill a hole in the month from savings.
- [TransactionRow](/components/transaction-row/): What was moved, as a list.
- [Meter](/components/meter/): One amount against its goal, nothing to move.
- [Slider](/components/slider/): One value.
