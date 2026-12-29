---
title: SplitBill
description: "A bill shared by dragging the line between two people. The parts always add up, to the cent."
template: reference
status: experimental
related: [components/transaction-row, components/slide-to-confirm, components/amount-input, components/slider]
---

Use it when a few people pay for one thing, and not everybody pays the same. The behaviour alone, for your own markup: [`@rivetjs/cdk/split-bill`](site:cdk/foundations/split-bill/).

## Usage

```tsx
import { SplitBill } from "@rivetjs/ui/split-bill";
```

::example{id=split-bill-basic}

## Anatomy

```tsx
import { SplitBill } from "@rivetjs/ui/split-bill";

const people = [
  { id: "you", name: "You" },
  { id: "mia", name: "Mia" },
];

export default () => (
  <SplitBill label="Dinner" people={people} total={8640} currency="EUR">
    <SplitBill.Head>
      Dinner <SplitBill.Total />
    </SplitBill.Head>
    <SplitBill.Bar />
    <SplitBill.People>
      {(person) => (
        <SplitBill.Person person={person()}>
          <SplitBill.PersonCheck />
          <SplitBill.PersonName />
          <SplitBill.PersonAmount />
        </SplitBill.Person>
      )}
    </SplitBill.People>
    <SplitBill.Footer>
      <SplitBill.EvenButton />
    </SplitBill.Footer>
  </SplitBill>
);
```

Without children the root draws `Head`, `Bar`, `People` and `Footer`, and each of them draws what is in it here. Buttons of yours go into `Footer`, beside "Split evenly".

Amounts are whole numbers of the smallest unit, `8640` is €86.40.

| Field of a person | Type     | Description                                                                |
| ----------------- | -------- | -------------------------------------------------------------------------- |
| `id`, `name`      | `string` | Required                                                                   |
| `image`           | `string` | Address of a picture. Without it the first letter of the name stands there |
| `color`           | `string` | Any CSS colour. Without it the chart colours, one after the other          |

## Examples

### Disabled

::example{id=split-bill-disabled}

### Controlled

::example{id=split-bill-controlled}

`value` takes a signal: write to it for a preset, read it for what everybody owes. Whoever does not take part is not in it.

### Guests

::example{id=split-bill-guests}

### Custom Person

::example{id=split-bill-custom-person}

A `Person` is a button, so a field or a button of yours stands beside it. The function child of `Bar` draws what is in the circle.

### Custom Layout

::example{id=split-bill-custom-layout}

`useSplitBill()` reads and changes the parts from anywhere inside.

### With a Tip

::example{id=split-bill-dinner}

### Ask for the Money

::example{id=split-bill-request}

### In a Receipt

::example{id=transaction-row-split}

## Customization

### Tailwind CSS

::example{id=split-bill-custom-styles}

### Global CSS

```css
@layer components {
  .split-bill {
    --split-bill-height: 64px;
    --split-bill-radius: 32px;
  }

  .split-bill__person {
    @apply rounded-none border-b border-separator;
  }
}
```

The variables are set on the root, so give them to `.split-bill` itself, not to a parent.

## Decisions

- A line moves money between the two people beside it. Nobody else pays more or less.
- Amounts go in steps, 10 of the smallest unit unless `step` says otherwise. The line itself follows the finger.
- In the middle between two people the line sticks a little, so half and half is easy to find.
- When somebody leaves, the others share that part as they shared the rest. The last one cannot leave.
- Another `total` keeps the parts. Add a tip and take it away again, and every cent is where it was.
- Cents that cannot be shared go to the people with the biggest remainder.
- Somebody who is added to `people` pays nothing until a press, or until `value` has an amount for them. When somebody is taken away, the others share that part as they shared the rest.
- `setAmount` takes the money from everybody else, by the parts they have.
- `onChange` comes with every step of a line, `onChangeEnd` once when it is let go: save there.

## Styling Reference

### CSS Classes

- `.split-bill` - The root.
- `.split-bill__head`, `.split-bill__title`, `.split-bill__total` - The line above.
- `.split-bill__bar`, `.split-bill__part`, `.split-bill__fill`, `.split-bill__photo`, `.split-bill__picture`, `.split-bill__initials` - The bar and the people in it.
- `.split-bill__handle`, `.split-bill__grip` - The lines between them.
- `.split-bill__people`, `.split-bill__person`, `.split-bill__check`, `.split-bill__name`, `.split-bill__amount` - The list.
- `.split-bill__footer`, `.split-bill__button` - The buttons below.

### CSS Variables

- `--split-bill-height`, `--split-bill-radius` - Height of the bar, and corners of its parts.
- `--split-bill-color` - Colour of a person, on their part, picture and row.

### Data Attributes

- `[data-dragging]` - On a handle, while it is held.
- `[aria-pressed]` - On a person: takes part or not.
- `[data-disabled="true"]` - Disabled.
- `[data-slot]`: `split-bill`, `split-bill-head`, `split-bill-total`, `split-bill-bar`, `split-bill-handle`, `split-bill-people`, `split-bill-person`, `split-bill-amount`, `split-bill-footer`, `split-bill-even`, `split-bill-status`.

## API Reference

See the [full module API](/api/rivetjs/ui/split-bill/) for every named export and prop type.

| Prop           | Type                                               | Default   | Description                                                                   |
| -------------- | -------------------------------------------------- | --------- | ----------------------------------------------------------------------------- |
| `total`        | `number`                                           | required  | What there is to pay. Everybody keeps their part when it changes              |
| `people`       | `readonly SplitBillPerson[]`                       | required  | `{ id, name, image?, color? }`, in the order of the bar. May change           |
| `value`        | `SplitBillValue \| Signal \| () => SplitBillValue` | -         | What everybody pays, by id. A signal is written too                           |
| `defaultValue` | `SplitBillValue`                                   | even      | The first value, when nobody holds it                                         |
| `onChange`     | `(value: SplitBillValue) => void`                  | -         | Every change, also while a line moves and when another `total` changes a part |
| `onChangeEnd`  | `(value: SplitBillValue) => void`                  | -         | The finger let go, or a key or button was pressed                             |
| `step`         | `number`                                           | `10`      | Smallest step of a line. A key moves ten of them                              |
| `currency`     | `string`                                           | `"USD"`   | ISO 4217 code                                                                 |
| `locale`       | `string`                                           | provider  | Language of the numbers                                                       |
| `label`        | `Content`                                          | -         | What the bill is for                                                          |
| `children`     | `Content`                                          | all parts | The layout                                                                    |
| `isDisabled`   | `boolean`                                          | `false`   | Nothing can be changed                                                        |
| `isSilent`     | `boolean`                                          | `false`   | No ticks in the hand                                                          |
| `labels`       | `Partial<SplitBillLabels>`                         | English   | Every word, see below                                                         |

The other props go to the root `div`.

### Parts

Each takes `class`, `style`, `ref` and the attributes of its element. A handler of yours runs before ours, and `event.preventDefault()` in a click or key handler keeps ours from running. To keep a gesture from starting, use `isDisabled`.

| Part                     | `children`                                                     | Default                                     |
| ------------------------ | -------------------------------------------------------------- | ------------------------------------------- |
| `SplitBill.Head`         | `Content`                                                      | `label` and `Total`                         |
| `SplitBill.Total`        | None, its digits roll                                          | -                                           |
| `SplitBill.Bar`          | `(person) => Content`, in the circle                           | The picture, or the first letter            |
| `SplitBill.People`       | `(person) => Content`, a row                                   | `Person`                                    |
| `SplitBill.Person`       | `Content`, or a function of the state below. It needs `person` | `PersonCheck`, `PersonName`, `PersonAmount` |
| `SplitBill.PersonCheck`  | In place of the check                                          | The check                                   |
| `SplitBill.PersonName`   | `Content`                                                      | The name                                    |
| `SplitBill.PersonAmount` | None, its digits roll                                          | -                                           |
| `SplitBill.Footer`       | `Content`                                                      | `EvenButton`                                |
| `SplitBill.EvenButton`   | `Content`                                                      | "Split evenly"                              |

| State of a person               | Type               | Description                                      |
| ------------------------------- | ------------------ | ------------------------------------------------ |
| `id`, `name()`                  | `string`           | Who it is                                        |
| `amount()`, `value()`           | `string`, `number` | What they pay: as text, and in the smallest unit |
| `isIn()`                        | `boolean`          | Takes part                                       |
| `toggle()`, `setAmount(amount)` |                    | Joins or leaves; pays this much                  |
| `defaultChildren()`             | `Content`          | What we draw                                     |

### useSplitBill

For a component of yours inside.

| State or action          | Type                | Description                                       |
| ------------------------ | ------------------- | ------------------------------------------------- |
| `value()`                | `SplitBillValue`    | What everybody pays, by id                        |
| `amount(id)`, `isIn(id)` | `number`, `boolean` | One person                                        |
| `toggle(id)`             |                     | Joins or leaves. The last one cannot leave        |
| `setAmount(id, amount)`  |                     | This one pays `amount`, the others share the rest |
| `even()`                 |                     | The same for everybody who takes part             |

### Labels

| Label                    | Default                  |
| ------------------------ | ------------------------ |
| `even`                   | "Split evenly"           |
| `people`                 | "Who pays"               |
| `between(before, after)` | "Between You and Mia"    |
| `last`                   | "Somebody has to pay"    |
| `said(parts)`            | "You €43.20, Mia €43.20" |

## Accessibility

- A line is a slider with the name "Between You and Mia". It says both amounts.
- Arrow keys move a line by ten steps, with Shift, Page Up and Page Down by more, Home and End to the ends.
- The people are toggle buttons. After a press, after "Split evenly" and after another total, a live region says what everybody pays.
- The colours only repeat what names and pictures say.
- With reduced motion the parts change at once.

## Related Components

- [TransactionRow](/components/transaction-row/): Put it into the receipt of the payment.
- [SlideToConfirm](/components/slide-to-confirm/): Asking everybody for their part.
- [AmountInput](/components/amount-input/): Type the total first.
- [Slider](/components/slider/): One value, or a range.
