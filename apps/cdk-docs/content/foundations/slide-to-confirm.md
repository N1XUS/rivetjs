---
title: Slide to confirm
description: "A thumb slid to the end confirms; the bar closes, waits for a promise and opens into the answer."
template: guide
status: experimental
related: [foundations/gestures, foundations/hold-button, foundations/swipe-actions]
---

`attachSlideToConfirm` moves the parts of your own markup. For a styled bar, use [`SlideToConfirm`](https://ui.rivetjs.severyn.pro/components/slide-to-confirm/) from `@rivetjs/ui`.

## Markup

The parts are found by attribute. Only the thumb and the two halves have to be there.

```html
<div data-slide-to-confirm class="slide">
  <div data-slide-half="left" class="half left"><div class="bar"></div></div>
  <div data-slide-half="right" class="half right"><div class="bar"></div></div>
  <div data-slide-label class="center"><span data-slide-text>Slide to unlock</span></div>
  <div data-slide-hint class="hint">…</div>
  <div class="window">
    <div data-slide-fill class="fill"></div>
    <span data-slide-action class="action">Unlock</span>
  </div>
  <div data-slide-thumb class="thumb" role="slider" tabindex="0" aria-label="Slide to unlock" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"></div>
  <div data-slide-result class="center"><span data-slide-result-label>Unlocked</span></div>
</div>
```

The bar is drawn twice, each time behind a window over one half. The halves slide towards the middle and look like one bar that gets shorter, without a change of width.

```css
.slide {
  position: relative;
  height: 60px;
  /* The page stays still on the very first slide; up and down still scroll it. */
  touch-action: pan-y;
}
.half {
  position: absolute;
  inset-block: 0;
  width: 50%;
  overflow: hidden;
}
.half.left {
  left: 0;
}
.half.right {
  right: 0;
}
.bar {
  position: absolute;
  inset-block: 0;
  width: 200%;
  border-radius: 30px;
  background: black;
}
.half.right > .bar {
  right: 0;
}
```

Plain words in `data-slide-text` go under the thumb letter by letter. For anything else, such as a price in bold, leave that attribute out: the `data-slide-label` then fades as one piece, and nothing inside of it is touched.

## Attach

```tsx check
import { attachSlideToConfirm, type SlideToConfirmController } from "@rivetjs/cdk/slide-to-confirm";
import { onCleanup } from "@rivetjs/reactivity";
import { clientEffect, ref } from "@rivetjs/runtime/dom";
import type { Content } from "@rivetjs/runtime/jsx-runtime";

export function Slide(props: { children: Content; onConfirm: () => Promise<void> }) {
  const root = ref<HTMLDivElement>();
  let slide: SlideToConfirmController | undefined;
  const attach = () => (slide ??= attachSlideToConfirm(root()!, { onConfirm: () => props.onConfirm(), resetAfter: 2000 }));
  clientEffect(() => void attach(), { when: "interaction" });
  onCleanup(() => slide?.destroy());
  return (
    <div
      ref={root}
      data-slide-to-confirm=""
      onPointerDown={(event) => attach().press(event)}
      onKeyDown={(event) => attach().key(event)}
      onFocusOut={() => attach().blur()}
    >
      {props.children}
    </div>
  );
}
```

The handlers make the first touch count on a page that has run nothing yet. See [the first touch of a page](/foundations/gestures/#the-first-touch-of-a-page).

## Options

| Option                         | Default | Behavior                                                                      |
| ------------------------------ | ------- | ----------------------------------------------------------------------------- |
| `isDisabled`                   | `false` | The thumb does not move.                                                      |
| `isSilent`                     | `false` | No vibration at the end.                                                      |
| `onConfirm()`                  | -       | Runs inside the event that confirmed. A returned promise is waited for.       |
| `onStateChange(state, error?)` | -       | `"idle"`, `"waiting"` or `"done"`. After a failure: `"idle"` with the error.  |
| `resetAfter`                   | -       | Milliseconds after which the bar comes back from the answer.                  |
| `onProgress(progress)`         | -       | `0` to `1` while the thumb moves. Also writes `--slide-progress`.             |
| `valueText(percent, isReady)`  | English | The `aria-valuetext` of the slider: `"40%"`, then `"Press Enter to confirm"`. |

Options are read when they are needed, so getters stay live. `onProgress` is read once.

## Controller

| Member                                 | Behavior                                                             |
| -------------------------------------- | -------------------------------------------------------------------- |
| `state`                                | Where it is.                                                         |
| `confirm()`                            | The same as a slide to the end.                                      |
| `show(state, isInstant?)`              | Goes to a state without `onConfirm`, when something else decides it. |
| `reset()`                              | Back to the start, also from the answer.                             |
| `press(event)`, `key(event)`, `blur()` | For the handlers above.                                              |
| `destroy()`                            | Removes listeners and styles.                                        |

## State

| Attribute     | Behavior                                                           |
| ------------- | ------------------------------------------------------------------ |
| `data-state`  | `waiting` or `done`. Absent while the bar can be slid.             |
| `data-active` | From the first move until the thumb rests. Put `will-change` here. |
| `data-near`   | Letting go confirms.                                               |
| `data-failed` | The last promise was rejected. Gone with the next slide.           |

## Accessibility

- The thumb needs `role="slider"` and a name. The value is kept up to date.
- Arrow keys, Home and End move the thumb. Enter or Space confirms, only at the end.
- Announce the answer in a live region of your own: write it in `onStateChange`.
