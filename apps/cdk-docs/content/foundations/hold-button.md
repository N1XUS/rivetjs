---
title: Hold button
description: "Fills while it is held and springs back when it is let go early."
template: guide
status: experimental
related: [foundations/gestures, foundations/slide-to-confirm, foundations/hold-menu]
---

`attachHoldButton` gives a button of your own the time to hold. For a styled one, use [`HoldButton`](https://ui.rivetjs.severyn.pro/components/hold-button/) from `@rivetjs/ui`.

## Markup

The parts are found by attribute.

```html
<button data-hold-button class="hold">
  <span data-hold-labels class="labels">Delete project</span>
  <span data-hold-fill class="fill" aria-hidden="true"><span data-hold-fill-content class="content"></span></span>
</button>
```

```css
.hold {
  position: relative;
  overflow: clip;
  /* A held finger trembles, and the page must not take it for a scroll. */
  touch-action: none;
  background: mistyrose;
  color: darkred;
}
/* One pixel more than all of it: buttons are rarely a whole number of pixels wide. */
.fill {
  position: absolute;
  inset: 0;
  overflow: hidden;
  transform: translateX(calc(-100% - 1px));
  background: darkred;
  color: white;
}
.content {
  position: absolute;
  inset: 0;
  display: grid;
  place-items: center;
  transform: translateX(calc(100% + 1px));
}
```

While the button is held, a copy of the labels stands on the fill. The fill moves in, the copy moves the other way, so the text seems to stand still and only changes its colour. When the labels change meanwhile, the copy follows. For right to left pages swap the two transforms.

Instead of a fill there can be a ring: `[data-hold-ring="first"]` and `[data-hold-ring="second"]` are still windows over the right and the left half, and the arc in each of them is turned. Give the windows `opacity: 0`: a half is shown when its time begins.

## Attach

```tsx check
import { attachHoldButton, type HoldButtonController } from "@rivetjs/cdk/hold-button";
import { onCleanup } from "@rivetjs/reactivity";
import { clientEffect, ref } from "@rivetjs/runtime/dom";

export function DeleteButton(props: { onDelete: () => Promise<void> }) {
  const button = ref<HTMLButtonElement>();
  let hold: HoldButtonController | undefined;
  const attach = () => (hold ??= attachHoldButton(button()!, { onHold: () => props.onDelete() }));
  clientEffect(() => void attach(), { when: "interaction" });
  onCleanup(() => hold?.destroy());
  return (
    <button
      ref={button}
      type="button"
      data-hold-button=""
      onPointerDown={(event) => attach().press(event)}
      onKeyDown={(event) => attach().key(event)}
      onKeyUp={(event) => attach().key(event)}
      onClick={(event) => attach().click(event)}
    >
      <span data-hold-labels="">Delete project</span>
      <span data-hold-fill="" aria-hidden="true">
        <span data-hold-fill-content="" />
      </span>
    </button>
  );
}
```

The handlers make the first touch count on a page that has run nothing yet. See [the first touch of a page](/foundations/gestures/#the-first-touch-of-a-page).

## Options

| Option                         | Default | Behavior                                                                                    |
| ------------------------------ | ------- | ------------------------------------------------------------------------------------------- |
| `duration`                     | `1100`  | How long to hold, in milliseconds.                                                          |
| `isDisabled`                   | `false` | Cannot be pressed.                                                                          |
| `isSilent`                     | `false` | No vibration at the end.                                                                    |
| `onHold()`                     | -       | Held long enough. A returned promise is waited for; when it is rejected the fill goes back. |
| `onStateChange(state, error?)` | -       | `"idle"`, `"holding"`, `"hint"`, `"busy"` or `"done"`.                                      |
| `resetAfter`                   | `1600`  | How long `done` stays. `Infinity` keeps it.                                                 |

Options are read when they are needed, so getters stay live.

## Controller

| Member                                       | Behavior                                                                         |
| -------------------------------------------- | -------------------------------------------------------------------------------- |
| `state`                                      | Where it is.                                                                     |
| `press(event)`, `key(event)`, `click(event)` | For the handlers above. `click` answers a click that no finger made with a hint. |
| `cancel()`                                   | Lets go.                                                                         |
| `reset()`                                    | Back to the start, also from `done`.                                             |
| `destroy()`                                  | Removes listeners and styles.                                                    |

## State

| Attribute     | Behavior                                                                            |
| ------------- | ----------------------------------------------------------------------------------- |
| `data-state`  | `holding`, `hint` for two seconds after a press that was too short, `busy`, `done`. |
| `data-active` | Something moves. Put `will-change` here.                                            |

## Accessibility

- Space and Enter work held. A key that repeats does not start again.
- Say in `aria-description` that the button has to be held, and announce the states in a live region of your own.
- With reduced motion the fill still runs, because it shows how long to hold. Going back is a jump.
