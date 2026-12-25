---
title: TransactionRow
description: "A payment in a list that arrives, settles and opens into its own receipt where it stands."
template: reference
status: experimental
related: [components/payment-card, components/split-bill, components/list-view, components/accordion]
---

Use it for the payments of an account. The row does not lead to another page: its picture, name and amount become the head of the receipt.

## Usage

::example{id=transaction-row-list}

## Anatomy

```tsx
import { TransactionRow } from "@rivetjs/ui/transaction-row";

export default () => (
  <TransactionRow.List>
    <TransactionRow title="Green Corner" description="Today, 09:12" amount={-1265} currency="EUR">
      <TransactionRow.Detail label="Bread, eggs">€6.85</TransactionRow.Detail>
      <TransactionRow.Actions />
    </TransactionRow>
  </TransactionRow.List>
);
```

The amount is a whole number of the smallest unit, `-1265` is €12.65 spent. Money that comes in has a plus and is green. Without `children` a row is plain text and does not open.

## Examples

### Paying now

::example{id=transaction-row-live}

`isNew` lets a row come in from above. While `status` is `"pending"`, a line runs around the picture. With `"settled"` it closes and a check appears, with `"failed"` the row says why.

### Anything in the receipt

::example{id=transaction-row-split}

`isOpen` takes a signal, so a button in the receipt can close it.

## Decisions

- One receipt is open at a time. The other one closes while the new one opens. `isMultiple` on the list allows more.
- The page makes room as the row grows: what stands below it, and a card around it, move along.
- A press on the way turns the row around where it is.
- Rows that the server rendered are simply there, also when they are new.
- A payment that was settled when the page came has no check. The check is for somebody who watched.
- The amount grows in the receipt, a long one less.

## With other components

- [SplitBill](/components/split-bill/): In the receipt of a dinner.
- [PaymentCard](/components/payment-card/): The card above its list.
- [Button](/components/button/): In `TransactionRow.Actions`, all as wide as each other.

## Styling Reference

### CSS Classes

- `.transaction-row__list` - The list.
- `.transaction-row` - A row.
- `.transaction-row__surface`, `.transaction-row__head`, `.transaction-row__more` - The background of the receipt, the button, what it shows.
- `.transaction-row__thumb`, `.transaction-row__picture`, `.transaction-row__image`, `.transaction-row__ring`, `.transaction-row__badge` - The picture and the state around it.
- `.transaction-row__name`, `.transaction-row__title`, `.transaction-row__description`, `.transaction-row__amount` - The words.
- `.transaction-row__detail`, `.transaction-row__label`, `.transaction-row__value`, `.transaction-row__actions` - The receipt.

### CSS Variables

- `--transaction-row-scale` - How much the amount grows in the receipt.

### Data Attributes

- `[data-open]` - The receipt has a place in the page, also while it closes.
- `[data-status="pending"]`, `[data-status="settled"]`, `[data-status="failed"]` - The state of the payment.
- `[data-income="true"]` - Money that comes in.
- `[data-slot]`: `transaction-row-list`, `transaction-row`, `transaction-row-head`, `transaction-row-thumb`, `transaction-row-name`, `transaction-row-amount`, `transaction-row-more`, `transaction-row-detail`, `transaction-row-actions`, `transaction-row-status`.

## API Reference

See the [full module API](/api/rivetjs/ui/transaction-row/) for every named export and prop type.

### TransactionRow

| Prop           | Type                                 | Default  | Description                                                    |
| -------------- | ------------------------------------ | -------- | -------------------------------------------------------------- |
| `title`        | `string`                             | required | Who got the money, or who sent it                              |
| `amount`       | `number`                             | required | In the smallest unit, negative when it was spent               |
| `description`  | `string`                             | -        | When, how, what for                                            |
| `currency`     | `string`                             | `"USD"`  | ISO 4217 code                                                  |
| `locale`       | `string`                             | provider | Language of the amount                                         |
| `image`        | `string`                             | -        | Address of a picture                                           |
| `icon`         | `Content`                            | -        | Instead of a picture. Without both: the first letter           |
| `status`       | `"pending" \| "settled" \| "failed"` | -        | State of a payment that is on its way                          |
| `isNew`        | `boolean`                            | `false`  | Comes in from above                                            |
| `isOpen`       | `boolean \| Signal \| () => boolean` | -        | Whether the receipt is open. A signal is written too           |
| `defaultOpen`  | `boolean`                            | `false`  | Open at first                                                  |
| `onOpenChange` | `(isOpen: boolean) => void`          | -        | Opened or closed, also because another row opened              |
| `labels`       | `Partial<TransactionRowLabels>`      | English  | `pending`, `settled`, `failed`. The last one can give a reason |
| `children`     | `Content`                            | -        | The receipt                                                    |

The other props go to the `li`.

### TransactionRow.List

| Prop         | Type      | Default | Description                   |
| ------------ | --------- | ------- | ----------------------------- |
| `isMultiple` | `boolean` | `false` | More than one receipt is open |

### TransactionRow.Detail

| Prop       | Type      | Default  | Description            |
| ---------- | --------- | -------- | ---------------------- |
| `label`    | `Content` | required | What it is             |
| `children` | `Content` | -        | Its price, name or day |

For your own markup, use [`attachTransactionRow`](https://cdk.rivetjs.severyn.pro/foundations/transaction-row/).

## Accessibility

- The rows are a list. A row with a receipt is a button that says whether it is open.
- Enter and Space open and close it. Escape closes it from anywhere inside, and the focus goes back to the button.
- A closed receipt cannot be reached with the keyboard or a screen reader.
- A live region says once when a payment settled or failed, with the name and the amount.
- With reduced motion rows open at once and the line around the picture stands still.

## Related Components

- [Accordion](/components/accordion/): Text that opens below its title.
- [ListView](/components/list-view/): Rows that can be selected.
