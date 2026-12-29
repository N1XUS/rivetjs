---
title: Swipe reply
description: "Pull a message to answer, hold it for reactions, and an icon that flies and lands."
template: guide
status: experimental
related: [foundations/gestures, foundations/swipe-actions, foundations/chat]
---

`attachSwipeReply` gives a chat message two gestures: pull it aside to answer, hold it for a bar of reactions. You render the bar and the reaction. The module waits for them and brings them in.

## Import and example

```tsx check
import { attachSwipeReply, type SwipeReplyController } from "@rivetjs/cdk/swipe-reply";
import { onCleanup, signal } from "@rivetjs/reactivity";
import { clientEffect, ref, Show } from "@rivetjs/runtime/dom";
import { Icon } from "@rivetjs/kit/icon";
import { Heart, Reply } from "lucide";

export function Message(props: { text: string; onReply: () => void }) {
  const root = ref<HTMLDivElement>();
  const isOpen = signal(false);
  const reaction = signal<string | null>(null);
  let message: SwipeReplyController | undefined;
  const attach = () =>
    (message ??= root()
      ? attachSwipeReply(root()!, {
          onReply: () => props.onReply(),
          onOpenChange: (isOn) => isOpen.set(isOn),
          onReact: (id) => reaction.set(id),
        })
      : undefined);
  clientEffect(() => void attach(), { when: "interaction" });
  onCleanup(() => message?.destroy());
  return (
    <div ref={root} data-swipe-reply="" class="message" onPointerDown={(event) => attach()?.press(event)} onKeyDown={(event) => attach()?.key(event)}>
      <div data-reply-content="">
        <span data-reply-arrow="" class="message__arrow" aria-hidden="true">
          <Icon icon={Reply} size={16} />
        </span>
        {props.text}
        <Show when={reaction()}>
          {(id) => (
            <span data-reaction-badge={id()} class="message__reaction">
              <Icon icon={Heart} size={16} aria-label="Heart" data-reaction-icon="" />
            </span>
          )}
        </Show>
      </div>
      <button type="button" onClick={() => attach()?.reply()}>
        Reply
      </button>
      <button type="button" onClick={() => attach()?.open()}>
        React
      </button>
      <Show when={isOpen()}>
        <div data-reaction-bar="" class="message__bar" role="toolbar" aria-label="Reactions">
          <button type="button" data-reaction="heart" aria-label="Heart" onClick={(event) => attach()?.pick(event.currentTarget)}>
            <Icon icon={Heart} data-reaction-icon="" />
          </button>
        </div>
      </Show>
    </div>
  );
}
```

```css
.message {
  position: relative;
  width: fit-content;
  touch-action: pan-y;
  user-select: none;
  -webkit-touch-callout: none;
}
.message__arrow {
  position: absolute;
  inset-inline-end: calc(100% + 8px);
  opacity: 0;
}
.message__reaction {
  position: absolute;
  inset-inline-end: -8px;
  bottom: -12px;
}
.message__bar {
  position: absolute;
  display: flex;
}
```

Put `overflow-x: hidden` on the scroll container of the chat. A message that is pulled leaves it for a moment.

## Pull to answer

The message follows the finger for 72 px, then less and less. From 56 px on letting go calls `onReply`; the finger has to come back to 46 px to change its mind. In a right-to-left chat the pull goes to the left.

## Reactions

- The bar opens after 380 ms. It comes out above the message, or below when there is no room.
- Slide to a reaction and let go, or let go first and tap.
- The picked icon jumps from the bar to `[data-reaction-badge]` and lands with two hops.
- Picking the reaction that is there already calls `onReact(null)`.

| Attribute                    | On                                                                             |
| ---------------------------- | ------------------------------------------------------------------------------ |
| `data-reaction="<id>"`       | A button of the bar. `aria-pressed="true"` when it is the one on the message.  |
| `data-reaction-icon`         | What flies: an icon, an emoji, a picture. In the button and in the badge.      |
| `data-reaction-more`         | Another button in the bar. Letting go on it clicks it.                         |
| `data-reaction-badge="<id>"` | The reaction on the message.                                                   |
| `data-reaction-count="<id>"` | One reaction with its number, when several people react. The icon lands on it. |
| `data-reaction-plate`        | In a count: the shape behind the one that is yours. Optional.                  |
| `data-reaction-pill`         | In the row of counts: the shape around all of them. Optional.                  |

The buttons may have any width and any order. The finger takes the nearest one.

A row of counts moves with `reactionCounts`: the shape behind yours glides to the next one, the row grows and shrinks. Call `note()` before you write the change and `go()` after it.

```ts
import { reactionCounts } from "@rivetjs/cdk/swipe-reply";

const motion = reactionCounts(() => document.querySelector<HTMLElement>("#counts"));

motion.note();
render(counts);
motion.go();
```

## Options

| Option                   | Default | Behavior                                                             |
| ------------------------ | ------- | -------------------------------------------------------------------- |
| `onReply`                | -       | Without it the message cannot be pulled.                             |
| `hasReactions`           | `true`  | Holding opens the bar.                                               |
| `onOpenChange`           | -       | Render `[data-reaction-bar]` on `true`, remove it on `false`.        |
| `onReact`                | -       | Render `[data-reaction-badge]` with this id, or remove it on `null`. |
| `isSelectable`           | `false` | The mouse selects text and neither pulls nor holds.                  |
| `isDisabled`, `isSilent` | `false` | No gestures; no vibration.                                           |

## Controller

| Member                                  | Behavior                                                            |
| --------------------------------------- | ------------------------------------------------------------------- |
| `isOpen`                                | The bar is open.                                                    |
| `reply()`                               | The same as a pull.                                                 |
| `open()`                                | Opens the bar with the focus in it. `close()` gives the focus back. |
| `pick(button)`                          | Picks the reaction of a button in the bar.                          |
| `key(event)`                            | Arrow keys, Home, End and Escape in the bar.                        |
| `press(event)`, `cancel()`, `destroy()` | See [Gestures](/foundations/gestures/).                             |

## Quote

`moveQuote(box, isOpen, before)` animates the box above the composer that shows what is being answered. Give the box its new size first, then call it with the height it had before. It returns the new height: keep it for the next call, because right after this one the box still has the height it starts from. When a message was answered a moment ago, its arrow flies into `[data-reply-quote-icon]`.

Lay the content of the box out against its bottom edge, so it does not move while the box grows.

## Styled component

[SwipeReply](https://ui.rivetjs.severyn.pro/components/swipe-reply/) in Rivet UI is built on this module.
