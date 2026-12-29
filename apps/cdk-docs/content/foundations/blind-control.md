---
title: Blind control
description: "A blind that is pulled by its rail and tilted sideways, on a window that does not catch a scroll."
template: guide
status: experimental
related: [foundations/device, foundations/gestures]
---

`attachBlindControl` gives a window of your own its two gestures. For a styled one, use [`BlindControl`](https://ui.rivetjs.severyn.pro/components/blind-control/) from `@rivetjs/ui`.

## Markup

```html
<div data-blind-window style="touch-action: pan-y">
  <!-- slats -->
  <div data-blind-rail style="touch-action: none; height: 44px"></div>
</div>
```

A finger lifts the blind by the rail only, so a scroll that starts on the window belongs to the page. A mouse may pull anywhere. Move the rail with the blind, and make it at least 44 px high.

## Attach

```tsx check
import { attachBlindControl, type BlindControlController } from "@rivetjs/cdk/blind-control";
import { onCleanup, signal, untrack } from "@rivetjs/reactivity";
import { clientEffect, ref } from "@rivetjs/runtime/dom";

export function Blind() {
  const pane = ref<HTMLDivElement>();
  const open = signal(0.5);
  let blind: BlindControlController | undefined;
  const attach = () =>
    (blind ??= attachBlindControl(pane()!, {
      level: () => untrack(open),
      tilt: 0.25,
      travel: () => 200,
      onLevel: (level) => open.set(level),
      drawTilt: (tilt) => pane()!.style.setProperty("--tilt", String(tilt)),
    }));
  clientEffect(() => void attach(), { when: "interaction" });
  onCleanup(() => blind?.destroy());
  return (
    <div ref={pane} data-blind-window="" style={{ touchAction: "pan-y", "--open": String(open()) }} onPointerDown={(event) => attach().press(event)}>
      <div data-blind-rail="" style={{ touchAction: "none", height: "44px" }} />
    </div>
  );
}
```

## Options

| Option                                | Default | Behavior                                                                     |
| ------------------------------------- | ------- | ---------------------------------------------------------------------------- |
| `level()`                             | -       | How far it is open, 0 to 1, when a pull begins.                              |
| `travel()`                            | -       | The way of the rail from open to closed, in pixels.                          |
| `onLevel(level)`, `onLevelEnd(level)` | -       | With every step of the finger, and when it is up.                            |
| `tilt`                                | -       | How far the slats are shut at first, 0 to 1.                                 |
| `drawTilt(tilt)`                      | -       | With every frame of a turn, also while it settles.                           |
| `onTilt(tilt)`, `onTiltEnd(tilt)`     | -       | With every step of a turn, and with the quarter where the slats will stop.   |
| `hasTilt`                             | `true`  | `false`: a drag to the side does nothing.                                    |
| `isDisabled`                          | `false` | Nothing can be pulled.                                                       |

## Controller

| Member         | Behavior                                                                                      |
| -------------- | --------------------------------------------------------------------------------------------- |
| `tiltTo(tilt)` | Turns the slats there. What a finger said comes back without a second turn.                   |
| `press(event)` | For the handler above.                                                                        |
| `cancel()`     | Lets go.                                                                                      |
| `destroy()`    | Removes listeners.                                                                            |

`data-held` is on the window while the rail is pulled. On a page from right to left the slats turn the other way.

## Accessibility

- The gestures have no keyboard of their own. Put two `<input type="range">` on the window, one for the blind and one for its slats.
