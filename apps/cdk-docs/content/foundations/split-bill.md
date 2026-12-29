---
title: Split bill
description: "Parts of a whole that people drag against each other. Whole numbers that always add up."
template: guide
status: experimental
related: [foundations/money, foundations/gestures, foundations/text-transition]
---

`attachSplitBill` runs the parts of your own markup. For a styled one, use [`SplitBill`](https://ui.rivetjs.severyn.pro/components/split-bill/) from `@rivetjs/ui`.

## Markup

The parts are found by attribute and by the id of the person. A handle belongs to the person after it, so the first one has none. Every element may be missing: a bar without a list, a list without a bar.

```html
<div data-split-bill>
  <b data-split-total>$60.00</b>
  <div data-split-bar class="bar">
    <span data-split-part="you" class="part"><i data-split-fill class="fill"></i></span>
    <span data-split-photo="you" class="photo">Y</span>
    <span data-split-part="mia" class="part"><i data-split-fill class="fill"></i></span>
    <span data-split-photo="mia" class="photo">M</span>
    <span data-split-handle="mia" class="handle" role="slider" tabindex="0"></span>
  </div>
  <button type="button" data-split-person="you" aria-pressed="true">You <span data-split-amount>$30.00</span></button>
  <button type="button" data-split-person="mia" aria-pressed="true">Mia <span data-split-amount>$30.00</span></button>
</div>
```

```css
/* Every part is a frame as wide as the bar. It moves to its end and cuts off what hangs out; the color in it moves to its start. */
.bar {
  position: relative;
  height: 92px;
  container-type: inline-size;
  direction: ltr;
}
.part,
.fill {
  position: absolute;
  inset: 0;
  border-radius: 18px;
}
.part {
  overflow: hidden;
  transform-origin: 100% 50%;
}
.fill {
  background: lightsteelblue;
}
.photo {
  position: absolute;
  top: 50%;
  left: 0;
  width: 44px;
  height: 44px;
  pointer-events: none;
}
.handle {
  position: absolute;
  inset-block: 0;
  left: 0;
  width: 44px;
  touch-action: none;
}
/* Places count from the left. A right to left page sees the bar in a mirror. */
[dir="rtl"] .bar,
[dir="rtl"] .photo > * {
  scale: -1 1;
}
```

## Attach

```tsx check
import { formatMoney } from "@rivetjs/cdk/money";
import { attachSplitBill, type SplitBillController } from "@rivetjs/cdk/split-bill";
import { onCleanup } from "@rivetjs/reactivity";
import { ref } from "@rivetjs/runtime/dom";
import type { Content } from "@rivetjs/runtime/jsx-runtime";

export function Bill(props: { children: Content }) {
  const root = ref<HTMLDivElement>();
  let split: SplitBillController | undefined;
  const money = (amount: number) => formatMoney(amount, { currency: "USD" });
  const attach = () =>
    (split ??= attachSplitBill(root()!, {
      total: 6000,
      people: ["you", "mia"],
      format: money,
      handleLabel: (before, after) => `Between ${before} and ${after}`,
      handleText: (before, a, after, b) => `${before} ${money(a)}, ${after} ${money(b)}`,
    }));
  onCleanup(() => split?.destroy());
  return (
    <div
      ref={root}
      data-split-bill=""
      onPointerDown={(event) => attach().press(event)}
      onClick={(event) => attach().press(event)}
      onKeyDown={(event) => attach().key(event)}
    >
      {props.children}
    </div>
  );
}
```

## Options

Options can be getters, they are read when they are needed.

| Option                                      | Default | Behavior                                                        |
| ------------------------------------------- | ------- | --------------------------------------------------------------- |
| `total`                                     | -       | A whole number, in the smallest unit.                           |
| `people`                                    | -       | Ids in the order of the bar. Call `refresh()` after a change.   |
| `step`                                      | `10`    | Smallest step of a line. A key moves ten.                       |
| `format(amount)`, `decimal`                 | `"."`   | An amount as text, and its decimal sign for the rolling digits. |
| `handleLabel(before, after)`                | -       | Name of a line.                                                 |
| `handleText(before, amount, after, amount)` | -       | What a line says.                                               |
| `onChange(value)`, `onChangeEnd(value)`     | -       | `value` holds the amounts by id.                                |
| `onRefuse(id)`                              | -       | The last person was pressed.                                    |
| `isDisabled`, `isSilent`                    | `false` | Nothing can be changed; no ticks in the hand.                   |

A third argument of `attachSplitBill` is the first value. Without it everybody pays the same.

## Controller

| Member                       | Behavior                                                                                                                         |
| ---------------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| `value`                      | Amounts by id. Who does not take part is not in it.                                                                              |
| `press(event)`, `key(event)` | For the handlers above.                                                                                                          |
| `toggle(id)`                 | Somebody joins or leaves.                                                                                                        |
| `setAmount(id, amount)`      | One person pays this much, the others share the rest as before.                                                                  |
| `even()`                     | The same for everybody who takes part.                                                                                           |
| `show(value)`                | Shows another value without a report.                                                                                            |
| `refresh()`                  | The total, the language or the people changed. Reports when amounts change by it. Somebody new does not take part until a press. |
| `destroy()`                  | Stops everything.                                                                                                                |

## On the server

`splitBillPose(shares, width)` returns the styles of parts, their colors (`fills`), photos and handles. Places are in parts of the bar, so they fit any width. `width` only decides how big the pictures are. The browser uses the same function, so nothing moves when it takes over.
