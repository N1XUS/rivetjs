---
title: Hold menu
description: "Hold an item to lift it out and pick from a menu or a fan of actions without letting go."
template: guide
status: experimental
related: [foundations/gestures, foundations/swipe-actions, foundations/select-grid]
---

One module, two behaviours with the same options and the same controller. `attachHoldMenu` lifts a copy of the item and places a menu next to it. `attachHoldFan` places three to five actions around the finger. For styled ones, use [`HoldMenu`](https://ui.rivetjs.severyn.pro/components/hold-menu/) and [`HoldFan`](https://ui.rivetjs.severyn.pro/components/hold-fan/) from `@rivetjs/ui`.

## Markup

The trigger is in the page. The layer is rendered on top of everything when it is needed.

```html
<button data-hold-trigger data-cm aria-haspopup="menu" class="trigger">Pine forest</button>

<div data-hold-layer class="layer">
  <div data-hold-backdrop class="backdrop"></div>
  <div data-hold-menu role="menu" tabindex="-1" class="menu">
    <button data-hold-item role="menuitem" tabindex="-1">Share</button>
  </div>
</div>
```

The trigger may be any element: a button, a link, or a `div` with links, buttons and fields in it. A tap on those is theirs, a hold opens the menu. For such a `div` leave out `click`, and put a button with `data-hold-button` in it: no hold starts there. Pass its click as `click(event, button)` and it gets the focus back.

An action may be a link: `act` closes, then the browser follows it. `data-hold-name` on an action is its name in one word, for the letter keys and for `[data-hold-word]`, when its text is longer.

`data-cm` keeps the menu of the browser away on a page that has run nothing yet. A fan can have two more parts in the layer: `[data-hold-dot]` under the finger and `[data-hold-word]`, which gets the name of the marked action.

```css
.trigger {
  touch-action: manipulation;
  user-select: none;
  /* No preview of a picture or a link on iOS. */
  -webkit-touch-callout: none;
}
.backdrop {
  position: absolute;
  inset: 0;
  opacity: 0;
  transition: opacity 200ms;
}
.menu {
  visibility: hidden;
  opacity: 0;
  transition: opacity 200ms;
}
[data-open] > .backdrop {
  opacity: 1;
}
[data-open] > .menu {
  visibility: visible;
  opacity: 1;
}
```

Do not put `visibility` into the transition of the open state: focus moves into the menu at once.

## Attach

```tsx check
import { attachHoldMenu, type HoldController } from "@rivetjs/cdk/hold-menu";
import { Portal } from "@rivetjs/cdk/portal";
import { onCleanup, signal } from "@rivetjs/reactivity";
import { clientEffect, ref, Show } from "@rivetjs/runtime/dom";

export function Photo(props: { name: string; onShare: () => void }) {
  const trigger = ref<HTMLButtonElement>();
  const layer = ref<HTMLDivElement>();
  const isRendered = signal(false);
  let hold: HoldController | undefined;
  const attach = () => (hold ??= attachHoldMenu(trigger()!, { onRender: (isNeeded) => isRendered.set(isNeeded) }));
  clientEffect(() => void attach(), { when: "interaction" });
  onCleanup(() => hold?.destroy());
  return (
    <>
      <button
        type="button"
        ref={trigger}
        data-hold-trigger=""
        data-cm=""
        aria-haspopup="menu"
        onPointerDown={(event) => attach().press(event)}
        onContextMenu={(event) => attach().menu(event)}
        onKeyDown={(event) => attach().key(event)}
        onClick={(event) => attach().click(event)}
      >
        {props.name}
      </button>
      <Show when={isRendered()}>
        <Portal onPlaced={() => attach().place(layer() ?? undefined)}>
          <div ref={layer} data-hold-layer="">
            <div data-hold-backdrop="" />
            <div data-hold-menu="" role="menu" tabIndex={-1} aria-label={props.name}>
              <button type="button" data-hold-item="" role="menuitem" tabIndex={-1} onClick={(event) => attach().act(event.currentTarget, props.onShare)}>
                Share
              </button>
            </div>
          </div>
        </Portal>
      </Show>
    </>
  );
}
```

The handlers make the first touch count on a page that has run nothing yet. See [the first touch of a page](/foundations/gestures/#the-first-touch-of-a-page).

## Options

| Option                 | Default | Behavior                                                                                                    |
| ---------------------- | ------- | ----------------------------------------------------------------------------------------------------------- |
| `isDisabled`           | `false` | Nothing opens.                                                                                              |
| `isSilent`             | `false` | No vibration.                                                                                               |
| `onRender(isNeeded)`   | -       | `true` 90 ms after the finger landed: render the layer and pass it to `place`. `false`: take it away again. |
| `onOpenChange(isOpen)` | -       | It opened or closed.                                                                                        |

Options are read when they are needed, so getters stay live.

## Controller

| Member                                                               | Behavior                                                                                                                                                                          |
| -------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `isOpen`                                                             | Whether it is open.                                                                                                                                                               |
| `place(layer)`                                                       | The layer is on the page, or gone with `undefined`. Before or after opening.                                                                                                      |
| `open(point?, opener?)`, `close()`                                   | One layer per page is open. `open` puts the focus on the first action. `opener` gets it back; left out, what had it inside of the trigger, or the trigger.                        |
| `act(item, run, { isDismissing })`                                   | Closes, then runs. With `isDismissing` the lifted copy disappears first, `run` removes the item from your data and the others close the gap. If it is still there, it comes back. |
| `press(event)`, `click(event, opener?)`, `key(event)`, `menu(event)` | For the handlers above. Leave out `click` when a press has another meaning.                                                                                                       |
| `destroy()`                                                          | Closes at once and removes listeners and styles.                                                                                                                                  |

## Numbers

|               | Hold menu                                          | Hold fan                                           |
| ------------- | -------------------------------------------------- | -------------------------------------------------- |
| Hold          | 340 ms                                             | 320 ms                                             |
| While holding | The item shrinks to 94 %                           | The ring under the finger fills                    |
| Opens         | 54 px larger, up to 1.6 times, 16 px from the edge | 96 px around the finger, more in corners           |
| Marks         | The action under the finger                        | The nearest one within 46 px, it leans towards you |

`fanSpots(point, count, width, height)` gives the middles of the actions of a fan for a layout of your own.

## The lifted copy

The copy is inert and has no ids. Canvases are drawn again, and what looks different on top of the page, because a rule or a variable from around the item is missing there, gets the look of the original (up to 150 elements). A video starts anew.

## State

| Attribute      | Behavior                                                      |
| -------------- | ------------------------------------------------------------- |
| `data-open`    | On the layer while it is open.                                |
| `data-waiting` | On the layer of a fan: the finger rests, it is about to open. |
| `data-marking` | On the layer while an action is marked.                       |
| `data-marked`  | On the action under the finger, or with the focus.            |
| `data-side`    | On the menu: `top` or `bottom` of the item.                   |
| `data-picked`  | On the chosen action of a fan, until the layer is gone.       |

## Accessibility

- Enter and Space (through `click`), Shift + F10 and the context menu key open it. Focus moves in and comes back.
- Arrow keys, Home, End and first letters move between actions. Escape, Tab and a press outside close.
- The rest of the page is hidden from screen readers while it is open.
- When the system takes a hold away, as iOS can do on a page that is still starting, the menu stays open for a tap.
