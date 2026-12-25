---
title: SplitBill
description: "A bill shared by dragging the line between two people. The parts always add up, to the cent."
template: reference
status: experimental
related: [components/transaction-row, components/slide-to-confirm, components/amount-input, components/slider]
---

Use it when a few people pay for one thing, and not everybody pays the same.

## Usage

::example{id=split-bill-dinner}

## Anatomy

```tsx
import { SplitBill } from "@rivetjs/ui/split-bill";

const people = [
  { id: "you", name: "You" },
  { id: "mia", name: "Mia" },
];

export default () => <SplitBill label="Dinner" people={people} total={8640} currency="EUR" />;
```

Amounts are whole numbers of the smallest unit, `8640` is €86.40. `children` stand beside "Split evenly".

## Examples

### Ask for the money

::example{id=split-bill-request}

`value` takes a signal: write to it for a preset, read it for what everybody owes. Whoever does not take part is not in it.

### In a receipt

::example{id=transaction-row-split}

## Decisions

- A line moves money between the two people beside it. Nobody else pays more or less.
- Amounts go in steps, 10 of the smallest unit unless `step` says otherwise. The line itself follows the finger.
- In the middle between two people the line sticks a little, so half and half is easy to find.
- When somebody leaves, the others share that part as they shared the rest. The last one cannot leave.
- Another `total` keeps the parts. Add a tip and take it away again, and every cent is where it was.
- Cents that cannot be shared go to the people with the biggest remainder.

## With other components

- [TransactionRow](/components/transaction-row/): Put it into the receipt of the payment.
- [SlideToConfirm](/components/slide-to-confirm/): Asking everybody for their part.
- [ToggleButton](/components/toggle-button/): A tip that is on or off.

## Styling Reference

### CSS Classes

- `.split-bill` - The root.
- `.split-bill__head`, `.split-bill__title`, `.split-bill__total` - The line above.
- `.split-bill__bar`, `.split-bill__part`, `.split-bill__fill`, `.split-bill__photo`, `.split-bill__picture`, `.split-bill__initials` - The bar and the people in it.
- `.split-bill__handle`, `.split-bill__grip` - The lines between them.
- `.split-bill__people`, `.split-bill__person`, `.split-bill__check`, `.split-bill__name`, `.split-bill__amount` - The list.
- `.split-bill__footer`, `.split-bill__button` - The buttons below.

### CSS Variables

- `--split-bill-height` - Height of the bar.
- `--split-bill-color` - Colour of a person, on their part, picture and row.

### Data Attributes

- `[data-dragging]` - On a handle, while it is held.
- `[aria-pressed]` - On a person: takes part or not.
- `[data-disabled="true"]` - Disabled.
- `[data-slot]`: `split-bill`, `split-bill-head`, `split-bill-total`, `split-bill-bar`, `split-bill-handle`, `split-bill-people`, `split-bill-person`, `split-bill-amount`, `split-bill-footer`, `split-bill-even`, `split-bill-status`.

## API Reference

See the [full module API](/api/rivetjs/ui/split-bill/) for every named export and prop type.

| Prop           | Type                                               | Default  | Description                                                                   |
| -------------- | -------------------------------------------------- | -------- | ----------------------------------------------------------------------------- |
| `total`        | `number`                                           | required | What there is to pay. Everybody keeps their part when it changes              |
| `people`       | `readonly SplitBillPerson[]`                       | required | `{ id, name, image?, color? }`, in the order of the bar. Read once            |
| `value`        | `SplitBillValue \| Signal \| () => SplitBillValue` | -        | What everybody pays, by id. A signal is written too                           |
| `defaultValue` | `SplitBillValue`                                   | even     | The first value, when nobody holds it                                         |
| `onChange`     | `(value: SplitBillValue) => void`                  | -        | Every change, also while a line moves and when another `total` changes a part |
| `onChangeEnd`  | `(value: SplitBillValue) => void`                  | -        | The finger let go, or a key or button was pressed                             |
| `step`         | `number`                                           | `10`     | Smallest step of a line. A key moves ten of them                              |
| `currency`     | `string`                                           | `"USD"`  | ISO 4217 code                                                                 |
| `locale`       | `string`                                           | provider | Language of the numbers                                                       |
| `label`        | `Content`                                          | -        | What the bill is for                                                          |
| `children`     | `Content`                                          | -        | More buttons below                                                            |
| `isDisabled`   | `boolean`                                          | `false`  | Nothing can be changed                                                        |
| `isSilent`     | `boolean`                                          | `false`  | No ticks in the hand                                                          |
| `labels`       | `Partial<SplitBillLabels>`                         | English  | `even`, `people`, `between(before, after)`, `last`                            |

The other props go to the root `div`. For your own markup, use [`attachSplitBill`](https://cdk.rivetjs.severyn.pro/foundations/split-bill/).

## Accessibility

- A line is a slider with the name "Between You and Mia". It says both amounts.
- Arrow keys move a line by ten steps, Page Up and Page Down by more, Home and End to the ends.
- The people are toggle buttons. After a press, after "Split evenly" and after another total, a live region says what everybody pays.
- The colours only repeat what names and pictures say.
- With reduced motion the parts change at once.

## Related Components

- [Slider](/components/slider/): One value, or a range.
- [AmountInput](/components/amount-input/): Type the total first.
