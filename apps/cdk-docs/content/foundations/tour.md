---
title: Tour
description: "A light that walks from element to element with a note beside it."
template: guide
status: experimental
related: [foundations/gestures]
---

`attachTour` moves a light and a note over the page. Which steps there are and what the note says is yours. For a finished one, use [`Tour`](https://ui.rivetjs.severyn.pro/components/tour/) from `@rivetjs/ui`.

## Markup

A layer over the whole window, in the body.

```html
<div data-tour class="tour">
  <div data-tour-light class="light"></div>
  <div data-tour-note role="dialog" aria-modal="true" aria-label="Tour" tabindex="-1" class="note">
    <div data-tour-text><h2>Find a trip</h2><p>By place or by month.</p></div>
    <button data-tour-focus type="button">Next</button>
  </div>
</div>
```

The light is one picture: a hole of 8.5 px radius in a large dark square, as a radial gradient. The controller scales it, so the edge gets as soft as the hole is wide.

```css
.tour {
  position: fixed;
  inset: 0;
  overflow: clip;
  visibility: hidden;
  opacity: 0;
  transition:
    opacity 200ms,
    visibility 200ms;
}
.tour[data-open] {
  visibility: visible;
  opacity: 1;
  /* Visible at once, or the note cannot take the focus. */
  transition: opacity 200ms;
}
.light {
  position: absolute;
  top: 0;
  left: 0;
  background: radial-gradient(circle, transparent 8px, rgb(0 0 0 / 0.6) 13.5px);
}
.note {
  position: absolute;
  top: 0;
  left: 0;
  width: 272px;
}
```

## Attach

```ts
import { attachTour, canLight } from "@rivetjs/cdk/tour";

const steps = ["#search", "#share"].map((each) => document.querySelector(each)).filter(canLight);
let step = 0;
const tour = attachTour(layer, {
  onMove(move) {
    step += move === "next" ? 1 : move === "back" ? -1 : steps.length;
    if (steps[step]) tour.go(steps[step]);
    else void tour.close().then(() => tour.destroy());
  },
});
tour.go(steps[0]);
```

## Options

| Option         | Behavior                                                                                      |
| -------------- | --------------------------------------------------------------------------------------------- |
| `onMove(move)` | `"next"`, `"back"` or `"close"`: arrow keys, Escape, or a press beside the note (`"next"`).   |

## Controller

| Member       | Behavior                                                                                                  |
| ------------ | --------------------------------------------------------------------------------------------------------- |
| `go(target)` | Lights the element up and brings the note to it. The first time it opens the layer and takes the focus.   |
| `close()`    | Dark and note leave. Resolves when they are gone.                    |
| `destroy()`  | Removes listeners and gives the page back.                                                                |

## Where it goes

- An element out of sight is scrolled to. The light flies to where it is going to be, both at once.
- The note stands under its element, over it when there is no room, and beside one that fills the window.
- When the page scrolls or the window changes, both follow at once instead of flying.
- `canLight(element)` is `false` for one that is hidden or has no size.
- `lightOver` and `noteBeside` are the pure functions behind it.

## Accessibility

- Everything outside of the layer is inert while it is open.
- The focus moves to `[data-tour-focus]` once. Keep the same button for all steps and it stays there. When the tour ends, move it back to what opened it.
- With reduced motion light and note are there at once.
