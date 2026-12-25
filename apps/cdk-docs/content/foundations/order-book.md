---
title: Order book
description: "What is for sale and what is wanted around a price, live, and what an order would cost."
template: guide
status: experimental
related: [foundations/text-transition, foundations/effects, foundations/gestures]
---

`attachOrderBook` runs a ladder of levels of your own markup. For a styled one, use [`OrderBook`](https://ui.rivetjs.severyn.pro/components/order-book/) from `@rivetjs/ui`.

## Markup

```html
<div data-order-book>
  <div data-book-ladder class="ladder">
    <div data-book-level="ask 101.24" data-side="ask" class="level">
      <i data-book-bar class="bar"></i><span data-book-price>101.24</span> <span data-book-amount class="number">40</span>
    </div>
    <div class="middle"><b data-book-middle class="number">101.23</b> <span data-book-words></span></div>
    <div data-book-level="bid 101.22" data-side="bid" class="level">
      <i data-book-bar class="bar"></i><span data-book-price>101.22</span> <span data-book-amount class="number">30</span>
    </div>
  </div>
  <input type="range" min="-1" max="1" value="0" aria-label="Depth" />
</div>
```

```css
/* Two rows of 25 px and 50 px between them. */
.ladder {
  position: relative;
  height: 100px;
  touch-action: pan-y;
}
.level {
  position: absolute;
  inset: 0 0 auto;
  height: 25px;
  transition:
    transform 0.25s,
    opacity 0.2s;
}
.bar {
  position: absolute;
  inset: 0;
  transform-origin: 100% 0;
  opacity: 0.2;
  background: currentcolor;
}
.middle {
  position: absolute;
  inset: 25px 0 auto;
}
.number {
  display: inline-block;
}
```

## Attach

```tsx check
import { attachOrderBook, type BookLevel, type OrderBookController } from "@rivetjs/cdk/order-book";
import { onCleanup } from "@rivetjs/reactivity";
import { clientEffect, ref } from "@rivetjs/runtime/dom";
import type { Content } from "@rivetjs/runtime/jsx-runtime";

export function Book(props: { asks: readonly BookLevel[]; bids: readonly BookLevel[]; children: Content }) {
  const root = ref<HTMLDivElement>();
  let controller: OrderBookController | undefined;
  const attach = () =>
    (controller ??= attachOrderBook(root()!, {
      get asks() {
        return props.asks;
      },
      get bids() {
        return props.bids;
      },
      levels: 1,
      row: 25,
      middle: 50,
      format: (price) => price.toFixed(2),
      formatAmount: String,
      words: (order, gap) => (order ? `${order.side} ${order.amount} for ${order.cost.toFixed(2)}` : `Gap ${gap.toFixed(2)}`),
    }));
  // Live data: it starts when it can be seen.
  clientEffect(
    () => {
      void [props.asks, props.bids];
      attach().refresh();
    },
    { when: "visible" },
  );
  onCleanup(() => controller?.destroy());
  return (
    <div
      ref={root}
      data-order-book=""
      onPointerDown={(event) => attach().press(event)}
      onClick={(event) => attach().press(event)}
      onPointerMove={(event) => attach().hover(event)}
      onPointerLeave={(event) => attach().hover(event)}
      onKeyDown={(event) => attach().key(event)}
      onInput={() => attach().input()}
    >
      {props.children}
    </div>
  );
}
```

## Options

Options can be getters, they are read when they are needed.

| Option                              | Default | Behavior                                             |
| ----------------------------------- | ------- | ---------------------------------------------------- |
| `asks`, `bids`                      | -       | `{ price, amount }`, best price first.               |
| `levels`                            | `6`     | Rows on each side.                                   |
| `row`, `middle`                     | -       | Heights in pixels.                                   |
| `order`                             | -       | `{ side, amount }` of a form: its levels are marked. |
| `isPaused`                          | `false` | Nothing is written.                                  |
| `format`, `formatAmount`, `decimal` | `"."`   | Prices and amounts as text, and the decimal sign.    |
| `words(order, gap)`                 | -       | Beside the middle price.                             |
| `onOrder(order)`, `onPick(order)`   | -       | Under the finger; pressed.                           |
| `isSilent`                          | `false` | No ticks in the hand.                                |

## Controller

| Member                 | Behavior                                                                                            |
| ---------------------- | --------------------------------------------------------------------------------------------------- |
| `order`                | What is marked now.                                                                                 |
| `press`, `hover`       | For the ladder.                                                                                     |
| `key`, `input`, `blur` | For the range input: below zero the bids, above it the asks.                                        |
| `refresh()`            | Another book. Costs nothing until the next frame, and nothing at all off screen or in a hidden tab. |
| `destroy()`            | Stops everything.                                                                                   |

New rows are copies of the first one in the markup, so there has to be one.

## Arithmetic

`orderFor(side, levels, amount)` is what an order costs, every level at its own price. `orderOf(side, levels, count)` takes whole levels, `depthOf(levels)` sums them up.
