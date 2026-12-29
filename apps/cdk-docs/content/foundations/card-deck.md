---
title: Card deck
description: "Throws cards off a stack with the speed and turn of the hand, and brings them back."
template: guide
status: experimental
related: [foundations/gestures, foundations/swipe-actions, foundations/select-grid]
---

`attachCardDeck` throws the top card of a pile you render. For a finished one, use [`CardDeck`](https://ui.rivetjs.severyn.pro/components/card-deck/) from `@rivetjs/ui`.

## Markup

```html
<div data-card-deck class="deck">
  <div data-deck-card data-key="soup" data-top class="place" tabindex="-1">
    <div data-deck-face class="face">
      <span data-deck-mark="right" class="mark">Yes</span>
      Tomato soup
    </div>
  </div>
  <div data-deck-card data-key="toast" class="place" inert>…</div>
</div>
```

```css
.deck {
  display: grid;
  overflow-x: clip;
}
/* Its place in the pile is yours to style. */
.place {
  grid-area: 1 / 1;
}
/* This one is moved. */
.face {
  touch-action: pan-y;
}
.mark {
  opacity: 0;
}
```

You render the state, the deck moves what changed:

| Attribute                   | Meaning                                                                                                  |
| --------------------------- | -------------------------------------------------------------------------------------------------------- |
| `data-top`                  | The card that can be thrown.                                                                             |
| `data-gone="left \| right"` | Set it in `onSwipe`. Keep the card on the page until `onLeft`.                                           |
| `data-gone` taken away      | The card comes back from where it is. A card that is rendered again comes back from the side it went to. |

The deck sets `data-swiping` on a face under the finger or in flight. Put `will-change` there. Without a `data-deck-face` the first child of the card is moved. You may render what is in a card again at any time.

## Attach

```tsx check
import { attachCardDeck, type CardDeckController, type SwipeDirection } from "@rivetjs/cdk/card-deck";
import { onCleanup, signal } from "@rivetjs/reactivity";
import { clientEffect, For, ref } from "@rivetjs/runtime/dom";

export function Deck(props: { names: string[] }) {
  const deck = ref<HTMLDivElement>();
  const gone = signal<readonly { key: string; direction: SwipeDirection; isFlying: boolean }[]>([]);
  let controller: CardDeckController | undefined;
  const attach = () =>
    (controller ??= attachCardDeck(deck()!, {
      onSwipe: (key, direction) => gone.set([...gone(), { key, direction, isFlying: true }]),
      onLeft: (key) => gone.set(gone().map((card) => (card.key === key ? { ...card, isFlying: false } : card))),
    }));
  clientEffect(() => void attach(), { when: "interaction" });
  onCleanup(() => controller?.destroy());
  const cardOf = (name: string) => gone().find((card) => card.key === name);
  const top = () => props.names.find((name) => !cardOf(name));
  return (
    <>
      <div ref={deck} data-card-deck="" onPointerDown={(event) => attach().press(event)}>
        <For each={props.names.filter((name) => cardOf(name)?.isFlying !== false)} by={(name) => name}>
          {(name) => (
            <div data-deck-card="" data-key={name()} data-top={name() === top() ? "" : undefined} data-gone={cardOf(name())?.direction} tabIndex={-1}>
              <div data-deck-face="">{name()}</div>
            </div>
          )}
        </For>
      </div>
      <button type="button" onClick={() => attach().swipe("right")}>
        Keep
      </button>
      <button type="button" onClick={() => gone.set(gone().slice(0, -1))}>
        Undo
      </button>
    </>
  );
}
```

Keep the cards in the order of your data. A card that moves within the page would stop flying.

## Options

| Option                      | Default | Behavior                                                                                                             |
| --------------------------- | ------- | -------------------------------------------------------------------------------------------------------------------- |
| `onSwipe(key, direction)`   | -       | A card was thrown, by a finger or by `swipe`.                                                                        |
| `onLeft(key)`               | -       | It is out of sight. Take it off the page.                                                                            |
| `onProgress(progress, key)` | -       | How far a card is, on every frame: `-1` goes to the left, `1` to the right. Also `--card-deck-progress` on the card. |
| `isDisabled`                | `false` | Cards stay where they are.                                                                                           |
| `isSilent`                  | `false` | No vibration at the mark.                                                                                            |

Options are read when they are needed, so getters stay live.

## Controller

| Member             | Behavior                                                      |
| ------------------ | ------------------------------------------------------------- |
| `swipe(direction)` | Throws the top card. For your buttons.                        |
| `press(event)`     | For the handler above.                                        |
| `destroy()`        | Removes listeners and styles. Cards are back in their places. |

## Numbers

- A card goes when its distance and 0.18 of its speed per second are more than 120 px together.
- It turns 0.06 degrees per pixel, the other way when held in its lower half.
- Marks are fully shown at 90 px, where the hand feels a tick.
- `left` and `right` are sides of the screen, also in right to left pages.

## Accessibility

- Give buttons that do the same, and keep them focusable after the last card.
- Say in a live region which card is on top.
- Make the cards below `inert`.
- When the focus was on a thrown card, it moves to the next one. That is what `tabindex="-1"` is for.
