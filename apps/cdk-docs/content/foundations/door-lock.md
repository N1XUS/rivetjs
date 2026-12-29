---
title: Door lock
description: "A button that unlocks when it is held and locks with a tap, with a ring for the hold and for the time that is left."
template: guide
status: experimental
related: [foundations/device, foundations/hold-button, foundations/gestures]
---

`attachDoorLock` makes a lock of your own markup. For a styled one, use [`DoorLock`](https://ui.rivetjs.severyn.pro/components/door-lock/) from `@rivetjs/ui`. For another hold, use [Hold button](/foundations/hold-button/).

## Markup

```html
<button type="button" data-door-lock style="touch-action: pan-y" aria-label="Front door: Hold to unlock">
  <svg viewBox="0 0 100 100" style="transform: rotate(-90deg)">
    <circle data-lock-ring cx="50" cy="50" r="47" fill="none" stroke="currentColor" stroke-dasharray="295.31 590.62" stroke-dashoffset="354.4" />
  </svg>
  <svg data-lock-glyph viewBox="0 0 24 24"><!-- a padlock; its shackle has data-lock-bow --></svg>
</button>
```

The ring is dashed once as long as it is (`2 x pi x r`), and pushed out of sight by a little more than that. `touch-action: pan-y` lets a scroll take the finger away, and then nothing happens.

Ring and glyph may be missing or be drawn again. Any element can be the glyph: a garage door in place of the padlock. It nods when the door changes; only a part with `data-lock-bow` lifts.

## Attach

```tsx check
import { attachDoorLock, type DoorLockController } from "@rivetjs/cdk/door-lock";
import { onCleanup } from "@rivetjs/reactivity";
import { clientEffect, ref } from "@rivetjs/runtime/dom";
import type { Content } from "@rivetjs/runtime/jsx-runtime";

export function Lock(props: { children: Content; onUnlock: () => void; onLock: () => void }) {
  const button = ref<HTMLButtonElement>();
  let lock: DoorLockController | undefined;
  const attach = () => (lock ??= attachDoorLock(button()!, { face: "locked", onUnlock: () => props.onUnlock(), onLock: () => props.onLock() }));
  clientEffect(() => void attach(), { when: "interaction" });
  onCleanup(() => lock?.destroy());
  return (
    <button
      ref={button}
      type="button"
      data-door-lock=""
      data-rk="Enter Space"
      style={{ touchAction: "pan-y" }}
      onPointerDown={(event) => attach().press(event)}
      onClick={(event) => attach().click(event)}
      onKeyDown={(event) => attach().key(event)}
      onKeyUp={(event) => attach().key(event)}
    >
      {props.children}
    </button>
  );
}
```

## Options

| Option                 | Default | Behavior                                                                       |
| ---------------------- | ------- | ------------------------------------------------------------------------------ |
| `face`                 | -       | How it stands: `"locked"`, `"unlocking"`, `"locking"`, `"unlocked"`.           |
| `duration`             | `700`   | How long to hold, in milliseconds. Read once.                                  |
| `onUnlock()`           | -       | Held long enough, or pressed twice without a pointer.                          |
| `onLock()`             | -       | Pressed while it is unlocked.                                                  |
| `onConfirm(isWaiting)` | -       | One press without a pointer: `true`. The time for the second is over: `false`. |
| `isDisabled`           | `false` | Nothing can be pressed.                                                        |
| `isSilent`             | `false` | No ticks in the hand.                                                          |

## Controller

| Member                                       | Behavior                                                                         |
| -------------------------------------------- | -------------------------------------------------------------------------------- |
| `show(face, opensFor?)`                      | How it stands now. With `opensFor` the ring runs down in this many milliseconds. |
| `press(event)`, `click(event)`, `key(event)` | For the handlers above.                                                          |
| `cancel()`                                   | Lets go of a hold.                                                               |
| `destroy()`                                  | Removes listeners and styles.                                                    |

`data-held` is on the button while somebody holds it.

## What cannot open it

- A tap, a scroll, or a finger that moves more than 14 px away.
- One press of a key. It asks for a second press within four seconds. Holding the key for `duration` works too.
- The finger that lets go after a hold: it does not lock the door again.

## Accessibility

- A screen reader sends clicks without a pointer: two of them unlock. Say in the name of the button that the next press does it.
- With reduced motion the ring still fills, because it shows how long to hold.
