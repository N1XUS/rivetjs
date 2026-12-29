---
title: Cashflow line
description: "The balance of a month as a line, and bills on it that are dragged to other days."
template: guide
status: experimental
related: [foundations/scrub-chart, foundations/money, foundations/gestures]
---

`attachCashflowLine` runs the line and the bills of your own markup. For a styled one, use [`CashflowLine`](https://ui.rivetjs.severyn.pro/components/cashflow-line/) from `@rivetjs/ui`.

## Markup

```html
<div data-cashflow-line>
  <div data-cashflow-field class="field">
    <svg viewBox="0 0 900 320" preserveAspectRatio="none" class="drawing"><path data-cashflow-line-path /></svg>
    <div data-scrub-plot class="plot">
      <span data-scrub-mark="from"><i data-scrub-dot></i></span>
      <span data-scrub-mark="to"><i data-scrub-dot></i></span>
      <input type="range" data-scrub-input aria-label="Balance by day" />
    </div>
    <span data-cashflow-item="rent" class="item" role="slider" tabindex="0" aria-label="Rent">R</span>
    <span data-cashflow-tip class="tip"><b data-cashflow-tip-title></b> <span data-cashflow-tip-text></span></span>
  </div>
</div>
```

```css
.field {
  position: relative;
  height: 320px;
  container-type: inline-size;
  direction: ltr;
}
.drawing {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  fill: none;
  stroke: currentcolor;
}
.plot {
  position: absolute;
  inset: 0 0 auto;
  height: 168px;
  touch-action: pan-y;
}
.item {
  position: absolute;
  top: 0;
  left: 0;
  width: 44px;
  height: 44px;
  touch-action: pan-y;
}
/* It ends above the point it is about and is kept inside the field, whatever its size. */
.tip {
  position: absolute;
  top: 0;
  left: 0;
  width: 136px;
  opacity: 0;
}
.tip[data-shown] {
  opacity: 1;
}
```

## Attach

```tsx check
import { formatMoney } from "@rivetjs/cdk/money";
import { attachCashflowLine, dateOf, dayOf, type CashflowLineController } from "@rivetjs/cdk/cashflow-line";
import { onCleanup } from "@rivetjs/reactivity";
import { ref } from "@rivetjs/runtime/dom";
import type { Content } from "@rivetjs/runtime/jsx-runtime";

export function Month(props: { children: Content }) {
  const root = ref<HTMLDivElement>();
  let controller: CashflowLineController | undefined;
  const attach = () =>
    (controller ??= attachCashflowLine(root()!, {
      first: dayOf("2026-12-01"),
      count: 31,
      today: dayOf("2026-12-12"),
      balance: 182000,
      daily: 1800,
      items: [{ id: "rent", amount: -95000, day: dayOf("2026-12-15") }],
      format: (amount) => formatMoney(amount, { currency: "USD" }),
      formatDay: dateOf,
      describe: (id, day) => `${id} on ${dateOf(day)}`,
    }));
  onCleanup(() => controller?.destroy());
  return (
    <div ref={root} data-cashflow-line="" onPointerDown={(event) => attach().press(event)} onKeyDown={(event) => attach().key(event)}>
      {props.children}
    </div>
  );
}
```

Only `[data-cashflow-field]` and the plot have to be there. A bill without an element still counts. The texts of the bubble are written into `[data-cashflow-tip-title]` and `[data-cashflow-tip-text]`, so without them the bubble is yours: `onRead` says which day it is about.

## Options

Options can be getters, they are read when they are needed.

| Option                            | Default | Behavior                                                                         |
| --------------------------------- | ------- | -------------------------------------------------------------------------------- |
| `first`, `count`, `today`         | -       | Days as whole numbers: `dayOf("2026-12-01")`, and back with `dateOf(day)`.       |
| `balance`, `daily`                | `0`     | What is there before the first day, and what an ordinary day costs.              |
| `items`                           | -       | `{ id, amount, day, isFixed? }`. Up to today they only count.                    |
| `format`, `formatDay`, `describe` | -       | The words of the bubble and of a bill.                                           |
| `onPlan(plan)`                    | -       | With every day a bill passes: `{ balances, lowest, outOn }`.                     |
| `onRead(reading)`                 | -       | The bubble: `{ day, id? }`, `id` of the bill in the hand, `null` when it leaves. |
| `onMove(id, day)`                 | -       | The finger let go, or a key was pressed.                                         |
| `isDisabled`, `isSilent`          | `false` | Bills stay; no ticks in the hand.                                                |

## Controller

| Member                                   | Behavior                                                                   |
| ---------------------------------------- | -------------------------------------------------------------------------- |
| `plan`, `days`                           | The arithmetic now, and the day of every item.                             |
| `press`, `hover`, `key`, `input`, `blur` | For the field, the plot and the range input.                               |
| `refresh()`, `destroy()`                 | Other items or amounts, with their elements in the page; stops everything. |

## On the server

`cashflowPlan(input)` works the month out, `cashflowShape(balances)` gives the paths and the height of zero, `cashflowLevels(moves, count, width)` which bills stand above another one. The width is not known there: work the levels out for every step of `WIDTHS` and choose with a container query.
