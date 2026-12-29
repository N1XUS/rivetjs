---
title: Radial dial
description: "A round dial to turn: friction after a flick, then a spring to the nearest mark."
template: guide
status: experimental
related: [foundations/gestures, foundations/ruler-slider, foundations/text-transition]
---

`attachRadialDial` turns a dial of your own markup. For a styled one, use [`RadialDial`](https://ui.rivetjs.severyn.pro/components/radial-dial/) from `@rivetjs/ui`.

## Markup

The parts are found by attribute. Only the wheel is needed: without a number, a knob or an input the dial turns too, and one that is drawn later is found.

```html
<div data-radial-dial class="dial">
  <div data-dial-wheel class="wheel">
    <i data-dial-mark data-at="0" class="mark" style="--angle: -150deg"></i>
    <i data-dial-mark data-at="30" class="mark" style="--angle: 0deg"></i>
    <i data-dial-mark data-at="60" class="mark" style="--angle: 150deg"></i>
    <div class="ring"></div>
    <div data-dial-knob class="knob" style="transform: rotate(0deg)"></div>
    <div data-dial-middle class="middle"></div>
    <div data-dial-number class="number"><span data-dial-place>3</span><span data-dial-place>0</span></div>
    <input type="range" data-dial-input min="0" max="60" step="1" value="30" aria-label="Timer" />
  </div>
</div>
```

`data-at` of a mark is the step it stands on. The scale goes over 300 degrees, from `-150deg` to `150deg`, with the gap at the bottom.

```css
.wheel {
  position: relative;
  width: 288px;
  aspect-ratio: 1;
  border-radius: 50%;
}
/* The dial needs every direction. A scroll that starts beside the circle or in its middle is still the page's. */
.ring {
  position: absolute;
  inset: 0;
  border-radius: 50%;
  touch-action: none;
}
.middle {
  position: absolute;
  inset: 90px;
  border-radius: 50%;
}
.mark {
  position: absolute;
  top: 50%;
  left: 50%;
  width: 3px;
  /* --near: 0 to 1 close to the pointer. --lit: 0 to 1 once the pointer has passed. */
  height: calc(12px + 12px * var(--near, 0));
  background: color-mix(in oklab, blue calc(var(--lit, 0) * 100%), silver);
  transform-origin: 0 0;
  transform: rotate(var(--angle)) translate(-50%, -143px);
}
.knob {
  position: absolute;
  inset: 62px;
  pointer-events: none;
}
```

## Attach

```tsx check
import { attachRadialDial, type RadialDialController } from "@rivetjs/cdk/radial-dial";
import { onCleanup } from "@rivetjs/reactivity";
import { clientEffect, ref } from "@rivetjs/runtime/dom";
import type { Content } from "@rivetjs/runtime/jsx-runtime";

export function Dial(props: { children: Content; onSave: (value: number) => void }) {
  const root = ref<HTMLDivElement>();
  let dial: RadialDialController | undefined;
  const attach = () => (dial ??= attachRadialDial(root()!, { min: 0, max: 60, step: 1, formatValue: String, onChangeEnd: (value) => props.onSave(value) }));
  clientEffect(() => void attach(), { when: "interaction" });
  onCleanup(() => dial?.destroy());
  return (
    <div ref={root} data-radial-dial="" onPointerDown={(event) => attach().press(event)} onInput={(event) => attach().input(event)}>
      {props.children}
    </div>
  );
}
```

The handlers make the first touch count on a page that has run nothing yet. See [the first touch of a page](/foundations/gestures/#the-first-touch-of-a-page).

## Marks on the server

`dialMarks(range, stepsPerMark, labelEvery)` lists the marks with their angles, `dialAngle(index, range)` says how far the knob is turned, and `dialDigits(text, range)` spreads a number over its places. Use them to write the markup above for any value.

## Options

| Option               | Default       | Behavior                                     |
| -------------------- | ------------- | -------------------------------------------- |
| `min`, `max`, `step` | -             | The values. After a change call `refresh()`. |
| `formatValue(value)` | -             | The text of the number.                      |
| `valueText(value)`   | `formatValue` | The `aria-valuetext` of the range input.     |
| `onChange(value)`    | -             | With every step that passes.                 |
| `onChangeEnd(value)` | -             | The dial has stopped.                        |
| `onHold(isHeld)`     | -             | A finger took the dial, or let it go.        |
| `isDisabled`         | `false`       | The dial does not turn.                      |
| `isSilent`           | `false`       | No ticks in the hand.                        |

## Controller

| Member                         | Behavior                                                                                           |
| ------------------------------ | -------------------------------------------------------------------------------------------------- |
| `value`                        | The value at the pointer.                                                                          |
| `show(value)`                  | Turns the dial without a report. Ignored while a finger, a flick or a key turns it.                |
| `wave()`                       | One wave around the marks, for "time is up". `data-dial-readout` around your number grows with it. |
| `refresh()`                    | The range, the marks or a format changed.                                                          |
| `press(event)`, `input(event)` | For the handlers above.                                                                            |
| `destroy()`                    | Removes listeners and styles.                                                                      |

`data-active` is on the root while the dial turns, `data-held` while a finger is on it.

## How it turns

- The dial follows the way of the finger around the middle, from the first pixel. Close to the middle a small move would be a wild turn, so it counts for less there.
- A press that begins in `data-dial-middle` turns nothing: a finger scrolls the page there. It stops a dial that still turns. Mark buttons inside the dial with it as well. `touch-action: none` holds for everything inside an element, so set it on the ring, not on the wheel.
- After a flick only friction slows the dial, then a spring takes it to the nearest step. The whole way is known when the finger lifts: the knob plays it as keyframes, off the main thread.
- Past an end it resists, 25 degrees at most.

## Accessibility

- The range input is the slider: role, keys, form value and screen reader gestures come from the browser. Give it a name.
- With reduced motion the dial follows the finger and jumps to the step.
