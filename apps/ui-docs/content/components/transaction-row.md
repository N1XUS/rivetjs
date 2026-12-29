---
title: TransactionRow
description: "A payment in a list that arrives, settles and opens into its own receipt where it stands."
template: reference
status: experimental
related: [components/payment-card, components/split-bill, components/list-view, components/accordion]
---

Use it for the payments of an account. The row does not lead to another page: its picture, name and amount become the head of the receipt. The behaviour alone, for your own markup: [`@rivetjs/cdk/transaction-row`](site:cdk/foundations/transaction-row/).

## Usage

```tsx
import { TransactionRow } from "@rivetjs/ui/transaction-row";
```

::example{id=transaction-row-basic}

## Anatomy

Children are the receipt:

```tsx
<TransactionRow.List>
  <TransactionRow title="Green Corner" amount={-1265} currency="EUR">
    <TransactionRow.Detail label="Bread, eggs">€6.85</TransactionRow.Detail>
    <TransactionRow.Actions />
  </TransactionRow>
</TransactionRow.List>
```

A function as the child draws the whole row:

```tsx
<TransactionRow title="Green Corner" amount={-1265} currency="EUR">
  {(row) => (
    <>
      <TransactionRow.Head>
        <TransactionRow.Thumb>
          <TransactionRow.Picture />
          <TransactionRow.Ring />
          <TransactionRow.Badge status="settled" />
          <TransactionRow.Badge status="failed" />
        </TransactionRow.Thumb>
        <TransactionRow.Name>
          <TransactionRow.Title />
          <TransactionRow.Description />
        </TransactionRow.Name>
        <TransactionRow.Amount />
      </TransactionRow.Head>
      <TransactionRow.Receipt>
        <TransactionRow.Detail label="Bread, eggs">€6.85</TransactionRow.Detail>
      </TransactionRow.Receipt>
    </>
  )}
</TransactionRow>
```

The amount is a whole number of the smallest unit, `-1265` is €12.65 spent. Money that comes in has a plus and is green. Without `children` a row is plain text and does not open.

## Examples

### States

::example{id=transaction-row-states}

### Controlled

::example{id=transaction-row-controlled}

### Several open

::example{id=transaction-row-multiple}

### Links

::example{id=transaction-row-links}

### Receipt on request

::example{id=transaction-row-later}

`isExpandable` says that the row opens although there is nothing in it yet.

### Languages

::example{id=transaction-row-languages}

### Custom Amount

::example{id=transaction-row-currencies}

### Custom Layout

::example{id=transaction-row-custom-layout}

### A list and its receipts

::example{id=transaction-row-list}

### Paying now

::example{id=transaction-row-live}

`isNew` lets a row come in from above. While `status` is `"pending"`, a line runs around the picture. With `"settled"` it closes and a check appears, with `"failed"` the row says why.

### Anything in the receipt

::example{id=transaction-row-split}

## Customization

### Tailwind CSS

::example{id=transaction-row-custom-styles}

### Global CSS

```css
@layer components {
  .transaction-row__picture {
    @apply rounded-full;
  }

  .transaction-row__surface {
    @apply bg-accent-soft;
  }
}
```

`--transaction-row-scale` and `--transaction-row-amount-top` are set on every row, so give them to `TransactionRow`, not to a parent: the first through `style`, the second also through a class.

## Decisions

- One receipt is open at a time. The other one closes while the new one opens. `isMultiple` on the list allows more.
- The page makes room as the row grows: what stands below it, and a card around it, move along.
- A press on the way turns the row around where it is.
- Rows that the server rendered are simply there, also when they are new.
- A payment that was settled when the page came has no check. The check is for somebody who watched.
- The amount grows in the receipt, a long one less. More than one line of it gets more room there.
- `Thumb`, `Name` and `Amount` have fixed places in the open receipt. What you add beside them stays where it is.
- `Description` takes a text, its letters slide when it changes. For anything else put your own element into `Name`.
- A row is one button or one link, so no buttons in `Head`. They belong in the receipt.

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
- `--transaction-row-amount-top` - Place of the amount in the row, `12px`. Less for two lines.
- `--transaction-row-radius` - Corners of the open receipt, `2.25 × --radius`. In a card: corner of the card minus the room around the row. May come from a parent.
- `--transaction-row-amount-height` - Height of the amount, set while the row is open.

### Data Attributes

- `[data-open]` - The receipt has a place in the page, also while it closes.
- `[data-status="pending"]`, `[data-status="settled"]`, `[data-status="failed"]` - The state of the payment.
- `[data-income="true"]` - Money that comes in.
- `[data-slot]`: `transaction-row-list`, `transaction-row`, `transaction-row-head`, `transaction-row-thumb`, `transaction-row-name`, `transaction-row-amount`, `transaction-row-more`, `transaction-row-detail`, `transaction-row-actions`, `transaction-row-status`.

## API Reference

See the [full module API](/api/rivetjs/ui/transaction-row/) for every named export and prop type.

### TransactionRow

| Prop           | Type                                        | Default              | Description                                          |
| -------------- | ------------------------------------------- | -------------------- | ---------------------------------------------------- |
| `title`        | `string`                                    | required             | Who got the money, or who sent it                    |
| `amount`       | `number`                                    | required             | In the smallest unit, negative when it was spent     |
| `description`  | `string`                                    | -                    | When, how, what for                                  |
| `currency`     | `string`                                    | `"USD"`              | ISO 4217 code                                        |
| `locale`       | `string`                                    | provider             | Language of the amount                               |
| `image`        | `string`                                    | -                    | Address of a picture                                 |
| `icon`         | `Content`                                   | -                    | Instead of a picture. Without both: the first letter |
| `status`       | `"pending" \| "settled" \| "failed"`        | -                    | State of a payment that is on its way                |
| `isNew`        | `boolean`                                   | `false`              | Comes in from above                                  |
| `isOpen`       | `boolean \| Signal \| () => boolean`        | -                    | Whether the receipt is open. A signal is written too |
| `defaultOpen`  | `boolean`                                   | `false`              | Open at first                                        |
| `onOpenChange` | `(isOpen: boolean) => void`                 | -                    | Opened or closed, also because another row opened    |
| `formatAmount` | `(amount: number) => string`                | currency with a sign | The amount as text                                   |
| `href`         | `string`                                    | -                    | Makes a link of the row. There is no receipt then    |
| `isExpandable` | `boolean`                                   | with `children`      | Whether the row opens. Read once                     |
| `labels`       | `Partial<TransactionRowLabels>`             | English              | Every word, see below                                |
| `children`     | `Content`, or a function of the state below | -                    | The receipt. A function draws the whole row          |

The other props go to the `li`.

### Parts

Each takes `class`, `style`, `ref` and the attributes of its element. A handler of yours runs before ours, and `event.preventDefault()` in a click handler keeps ours from running.

| Part                         | `children`                                                                                 | Default                                    |
| ---------------------------- | ------------------------------------------------------------------------------------------ | ------------------------------------------ |
| `TransactionRow.Head`        | `Content`. A button, a link with `href`, or plain                                          | `Thumb`, `Name`, `Amount`                  |
| `TransactionRow.Thumb`       | `Content`, or a function of `{ status(), defaultChildren() }`. Hidden from a screen reader | `Picture`, `Ring`, two `Badge`             |
| `TransactionRow.Picture`     | `Content`                                                                                  | `image`, `icon`, or the first letter       |
| `TransactionRow.Ring`        | None                                                                                       | The line while a payment is on its way     |
| `TransactionRow.Badge`       | `Content`. It needs `status`, `"settled"` or `"failed"`, and is seen only then             | A check, a cross                           |
| `TransactionRow.Name`        | `Content`                                                                                  | `Title` and `Description`                  |
| `TransactionRow.Title`       | `Content`                                                                                  | The title                                  |
| `TransactionRow.Description` | A text. Takes only `class` besides                                                         | The description, or the word of the status |
| `TransactionRow.Amount`      | `Content`, also more than one line                                                         | The amount                                 |
| `TransactionRow.Receipt`     | `Content`. Its direct children come one after the other                                    | -                                          |

| State                                  | Type                                              | Description                     |
| -------------------------------------- | ------------------------------------------------- | ------------------------------- |
| `isOpen()`                             | `boolean`                                         | Whether the receipt is open     |
| `status()`                             | `"pending" \| "settled" \| "failed" \| undefined` | State of the payment            |
| `title()`, `description()`, `amount()` | `string`                                          | The words, the amount formatted |
| `toggle(isOpen?)`                      |                                                   | Opens or closes the receipt     |
| `defaultChildren()`                    | `Content`                                         | `Head` as we draw it            |

### useTransactionRow

For a component of yours inside: `isOpen()`, `status()`, `amount()` and `toggle(isOpen?)`, as above.

### Labels

| Label                         | Default                                                    |
| ----------------------------- | ---------------------------------------------------------- |
| `pending`                     | "Paying"                                                   |
| `settled`                     | "Paid"                                                     |
| `failed`                      | "Declined". Can give a reason                              |
| `said(title, amount, status)` | "Kiosk 21, -€3.20: Paid", read out when the status changes |

### TransactionRow.List

| Prop         | Type      | Default | Description                   |
| ------------ | --------- | ------- | ----------------------------- |
| `isMultiple` | `boolean` | `false` | More than one receipt is open |

### TransactionRow.Detail

| Prop       | Type      | Default  | Description            |
| ---------- | --------- | -------- | ---------------------- |
| `label`    | `Content` | required | What it is             |
| `children` | `Content` | -        | Its price, name or day |

## Accessibility

- The rows are a list. A row with a receipt is a button that says whether it is open.
- Enter and Space open and close it. Escape closes it from anywhere inside, and the focus goes back to the button.
- A closed receipt cannot be reached with the keyboard or a screen reader.
- A live region says once when a payment settled or failed, with the name and the amount.
- With reduced motion rows open at once and the line around the picture stands still.

## Related Components

- [SplitBill](/components/split-bill/): In the receipt of a dinner.
- [PaymentCard](/components/payment-card/): The card above its list.
- [Button](/components/button/): In `TransactionRow.Actions`, all as wide as each other.
- [Accordion](/components/accordion/): Text that opens below its title.
- [ListView](/components/list-view/): Rows that can be selected.
