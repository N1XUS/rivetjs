---
title: Transaction row
description: "A payment in a list that arrives, settles and opens into its own receipt where it stands."
template: guide
status: experimental
related: [foundations/gestures, foundations/money, foundations/swipe-actions]
---

`attachTransactionRow` opens a line of your own list into its receipt. For a styled one, use [`TransactionRow`](https://ui.rivetjs.severyn.pro/components/transaction-row/) from `@rivetjs/ui`.

## Markup

```html
<ul data-transaction-list class="list">
  <li data-transaction-row class="row">
    <span data-transaction-surface class="surface"></span>
    <button type="button" data-transaction-head class="head" aria-expanded="false" aria-controls="receipt">
      <span data-transaction-thumb class="thumb"></span>
      <span data-transaction-name class="name">Green Corner</span>
      <span data-transaction-amount class="amount">-€12.65</span>
    </button>
    <div data-transaction-more class="more" id="receipt">
      <p>Oranges, 2 kg</p>
      <p>Bread, eggs</p>
    </div>
  </li>
</ul>
```

The style sheet has both faces, closed and `[data-open]`. The script only plays the way between them, so the numbers of the open face are fixed:

```css
.list {
  display: flex;
  flex-direction: column;
  overflow: clip;
}
.row {
  --transaction-row-scale: 1.7;
  position: relative;
  flex: none;
  container-type: inline-size;
  overflow: clip;
}
.surface {
  position: absolute;
  inset: 0;
  opacity: 0;
}
.head {
  position: relative;
  display: flex;
  width: 100%;
  min-height: 68px;
  padding: 10px 12px 0 10px;
}
.name {
  flex: 1;
}
.thumb {
  width: 48px;
  height: 48px;
  transform-origin: 0 0;
}
.amount {
  margin-top: 12px;
  line-height: 24px;
  transform-origin: 100% 0;
}
.more {
  display: none;
}

[data-open] > .surface {
  opacity: 1;
}
[data-open] > .head {
  min-height: 106px;
}
[data-open] > .more {
  display: block;
}
[data-open] .thumb {
  transform: translate(6px, 6px) scale(1.5);
}
[data-open] .name {
  transform: translate(30px, 2px);
}
[data-open] .amount {
  transform: translate(calc(var(--transaction-row-scale) * 100% + 112px - 100cqi), 37px) scale(var(--transaction-row-scale));
}
```

In a right to left page turn the signs of the horizontal numbers and the origins around.

## Attach

```tsx check
import { attachTransactionRow, type TransactionRowController } from "@rivetjs/cdk/transaction-row";
import { onCleanup } from "@rivetjs/reactivity";
import { ref } from "@rivetjs/runtime/dom";
import type { Content } from "@rivetjs/runtime/jsx-runtime";

export function Row(props: { children: Content }) {
  const root = ref<HTMLLIElement>();
  let row: TransactionRowController | undefined;
  const attach = () => (row ??= attachTransactionRow(root()!));
  onCleanup(() => row?.destroy());
  return (
    <li ref={root} data-transaction-row="" onClick={(event) => attach().press(event)} onKeyDown={(event) => attach().key(event)}>
      {props.children}
    </li>
  );
}
```

## Controller

| Member                       | Behavior                                                                      |
| ---------------------------- | ----------------------------------------------------------------------------- |
| `isOpen`                     | What was asked for last.                                                      |
| `press(event)`, `key(event)` | For the handlers above. Escape closes and gives the focus back to the button. |
| `toggle(isOpen?)`            | Opens or closes. On the way it turns around where it is.                      |
| `arrive()`                   | A row that was just added comes in from above and pushes the others down.     |
| `destroy()`                  | Stops everything and removes its styles.                                      |

The only option is `onOpenChange(isOpen)`. It is also called when a row closes because another one of the same `[data-transaction-list]` opened. `data-multiple` on the list lets several stay open.

## How it moves

- The height of the row is animated, so the page below it and a card around it move along. Everything inside the row moves by `transform` and `opacity`.
- Any part may be missing or come later. An amount of more than one line needs a higher head: while the row is open, `--transaction-row-amount-height` on the row has the height of the amount. If it does not rest 12 px from the top, say where in `--transaction-row-amount-top` and end at `calc(49px - var(--transaction-row-amount-top))`.
- The amount goes down first and then along, below the name.
- The children of `[data-transaction-more]` appear one after the other.
- `[data-open]` stays until the row has closed. `aria-expanded` changes with the press.
