---
title: Payment card
description: "A card with two sides that is thrown round its axis and lands on a face, frost that grows from its edges, and digits that settle."
template: guide
status: experimental
related: [foundations/gestures, foundations/clipboard]
---

`attachPaymentCard` turns a card of your own markup. For a styled one with details to copy, use [`PaymentCard`](https://ui.rivetjs.severyn.pro/components/payment-card/) from `@rivetjs/ui`.

## Markup

```html
<div data-payment-card>
  <div data-card-stage class="stage">
    <div data-card-body class="body">
      <div data-card-face="front" class="face"><span data-card-frost class="frost"></span>Everyday, 2841</div>
      <div data-card-face="back" class="face back"><span data-card-frost class="frost"></span>4000 0012 3456 2841</div>
    </div>
  </div>
</div>
```

```css
.stage {
  perspective: 1000px;
  touch-action: pan-y;
}
.body {
  position: relative;
  aspect-ratio: 1.586;
  transform-style: preserve-3d;
}
.face {
  position: absolute;
  inset: 0;
  overflow: hidden;
  backface-visibility: hidden;
}
.back {
  visibility: hidden;
  transform: rotateY(180deg);
}
/* The crystals have this colour. */
.frost {
  color: white;
}
.frost canvas {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
}
```

## Attach

```tsx check
import { attachPaymentCard, type PaymentCardController } from "@rivetjs/cdk/payment-card";
import { onCleanup } from "@rivetjs/reactivity";
import { ref } from "@rivetjs/runtime/dom";
import type { Content } from "@rivetjs/runtime/jsx-runtime";

export function Card(props: { children: Content; onOpen: () => void; onClosed: () => void }) {
  const root = ref<HTMLDivElement>();
  let card: PaymentCardController | undefined;
  const attach = () =>
    (card ??= attachPaymentCard(root()!, {
      onAim: (isBack) => isBack && props.onOpen(),
      onRest: (isBack) => !isBack && props.onClosed(),
    }));
  onCleanup(() => card?.destroy());
  return (
    <div ref={root} data-payment-card="">
      <div data-card-stage="" onPointerDown={(event) => attach().press(event)} onClick={(event) => attach().press(event)}>
        {props.children}
      </div>
      <button type="button" onClick={() => attach().turn()}>
        Turn
      </button>
    </div>
  );
}
```

## Options

| Option           | Behavior                                                                                   |
| ---------------- | ------------------------------------------------------------------------------------------ |
| `onAim(isBack)`  | It is on its way to this side, or a finger took it over the edge. Ask for the details now. |
| `onTurn(isBack)` | The other side can be seen.                                                                |
| `onRest(isBack)` | It lies still. When it is the front, take the details out of the page.                     |
| `isSilent`       | No ticks in the hand.                                                                      |

## Controller

| Member                         | Behavior                                                                                        |
| ------------------------------ | ----------------------------------------------------------------------------------------------- |
| `isBack`, `angle`              | What is seen, and the degrees.                                                                  |
| `press(event)`                 | For the handlers above. A click on a button, a link or a field inside the card belongs to that. |
| `turn(isBack?)`                | To a side, or to the other one. Half way, it goes on from where it is.                          |
| `freeze(isFrozen, isInstant?)` | Frost grows from the edges, or melts. `isInstant` for a card that was frozen before.            |
| `destroy()`                    | Stops everything and removes the frost.                                                         |

Every element may be missing, or come later: it is looked for when the card turns, freezes or is pressed.

The sides change by `visibility` while the card stands on its edge: Safari shows parts of a side that looks away. The frost is a canvas that exists only while the card is frozen, and the same card freezes the same way every time.

## Digits

`settleDigits(element, text)` writes a number whose digits run first and settle from left to right. The third argument writes it at once, for example to hide it again. For copying, see [Clipboard](/foundations/clipboard/).
