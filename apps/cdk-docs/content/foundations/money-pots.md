---
title: Money pots
description: "Money in a few glasses of water: a drop is taken out of one and falls into another."
template: guide
status: experimental
related: [foundations/money, foundations/gestures, foundations/text-transition]
---

`attachMoneyPots` runs the pots of your own markup. For a styled one, use [`MoneyPots`](https://ui.rivetjs.severyn.pro/components/money-pots/) from `@rivetjs/ui`.

## Markup

```html
<div data-money-pots>
  <button type="button" data-pot="daily" aria-pressed="false">
    <span data-pot-tank class="tank"><span data-pot-water class="water"></span><canvas data-pot-canvas class="canvas"></canvas></span>
    Everyday <span data-pot-amount>$740</span>
  </button>
  <button type="button" data-pot="trip" aria-pressed="false">
    <span data-pot-tank class="tank"><span data-pot-water class="water"></span><canvas data-pot-canvas class="canvas"></canvas></span>
    Trip <span data-pot-amount>$280</span>
  </button>
  <span data-pots-drop class="drop" aria-hidden="true">
    <span data-pots-drop-body class="body"><span data-pots-drop-amount></span></span>
  </span>
</div>
```

```css
[data-money-pots] {
  position: relative;
}
[data-pot] {
  touch-action: pan-y;
}
/* The water has the text colour of its tank. */
.tank {
  position: relative;
  display: block;
  height: 200px;
  overflow: hidden;
  color: royalblue;
}
.water {
  position: absolute;
  inset: auto 0 0;
  background: currentcolor;
}
.canvas {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  visibility: hidden;
}
/* While it moves, the canvas stands in for the resting water. */
[data-moving] > .water {
  visibility: hidden;
}
[data-moving] > .canvas {
  visibility: visible;
}
.drop {
  position: absolute;
  top: 0;
  left: 0;
  visibility: hidden;
  pointer-events: none;
}
[data-held] > .drop,
[data-falling] > .drop {
  visibility: visible;
}
.body {
  position: absolute;
  inset: -32px auto auto -32px;
  width: 64px;
  height: 64px;
  border-radius: 50%;
  background: var(--money-pots-drop-color);
}
```

Every part but the pots may be missing, and may come later. A pot without a tank takes and gives drops at its middle; without `data-pots-drop` the money moves at once; without `data-pot-amount` no text is written. A pot whose button is `disabled` is left alone.

## Attach

```tsx check
import { formatMoney } from "@rivetjs/cdk/money";
import { attachMoneyPots, type MoneyPotsController } from "@rivetjs/cdk/money-pots";
import { onCleanup } from "@rivetjs/reactivity";
import { ref } from "@rivetjs/runtime/dom";
import type { Content } from "@rivetjs/runtime/jsx-runtime";

export function Pots(props: { children: Content }) {
  const root = ref<HTMLDivElement>();
  let controller: MoneyPotsController | undefined;
  const attach = () =>
    (controller ??= attachMoneyPots(root()!, {
      pots: [
        { id: "daily", amount: 74000 },
        { id: "trip", amount: 28000, goal: 90000 },
      ],
      drop: 5000,
      format: (amount) => formatMoney(amount, { currency: "USD", trimZeros: true }),
      describe: (id, amount) => `${id}, ${amount / 100} dollars`,
    }));
  onCleanup(() => controller?.destroy());
  return (
    <div
      ref={root}
      data-money-pots=""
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

| Option                      | Default | Behavior                                                       |
| --------------------------- | ------- | -------------------------------------------------------------- |
| `pots`                      | -       | `{ id, amount, goal? }`. A changed amount is shown.            |
| `drop`                      | -       | How much one drop takes.                                       |
| `format(amount)`, `decimal` | `"."`   | An amount as text, and its decimal sign.                       |
| `describe(id, amount)`      | -       | `aria-label` of a pot.                                         |
| `onMove(from, to, amount)`  | -       | May return a promise. When it fails the drop flies back.       |
| `onEvent(event)`            | -       | `lift`, `move`, `return`, `refuse`, `fail`: for a live region. |
| `onState(state)`            | -       | `{ amounts, held, waiting }` with every change of them.        |
| `isDisabled`, `isSilent`    | `false` | Nothing can be moved; no ticks in the hand.                    |

## Controller

| Member                       | Behavior                                                                                   |
| ---------------------------- | ------------------------------------------------------------------------------------------ |
| `amounts`, `held`            | What is in the pots, and the pot a drop was taken from.                                    |
| `press(event)`, `key(event)` | For the handlers above.                                                                    |
| `choose(id)`                 | Takes a drop out of this pot, or lets the one in the air fall into it.                     |
| `move(from, to, amount?)`    | Moves money the way two presses do. A promise: `true` when it arrived and `onMove` agreed. |
| `refresh()`, `destroy()`     | Other `pots`, or their elements were drawn anew; stops everything.                         |

## On the server

`potLevel(amount, goal)` is the height of the water, 0 to 1. The goal is at `GOAL_LEVEL`.
