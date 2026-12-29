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
    <div data-tour-text>
      <h2>Find a trip</h2>
      <p>By place or by month.</p>
    </div>
    <button data-tour-focus type="button">Next</button>
  </div>
</div>
```

The light is the hole. The controller gives it the place, the size and the corners of the target, 16 px larger on every side. The dark is a shadow around it that covers the window.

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
  box-shadow: 0 0 0 200vmax rgb(0 0 0 / 0.6);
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

| Option               | Behavior                                                                                    |
| -------------------- | ------------------------------------------------------------------------------------------- |
| `onMove(move)`       | `"next"`, `"back"` or `"close"`: arrow keys, Escape, or a press beside the note (`"next"`). |
| `isAdvancingOutside` | `false`: a press beside the note does nothing. Default `true`.                              |

## Controller

| Member       | Behavior                                                                                                |
| ------------ | ------------------------------------------------------------------------------------------------------- |
| `go(target)` | Lights the element up and brings the note to it. The first time it opens the layer and takes the focus. |
| `close()`    | Dark and note leave. Resolves when they are gone.                                                       |
| `destroy()`  | Removes listeners and gives the page back.                                                              |

## Where it goes

- An element out of sight is scrolled to. The light flies to where it is going to be, both at once.
- The note stands under its element, over it when there is no room, and beside one that fills the window.
- When the page scrolls or the window changes, both follow at once instead of flying. The note keeps its distance when something in it changes size, such as a picture that arrives.
- `canLight(element)` is `false` for one that is hidden or has no size.
- `lightOver` and `noteBeside` are the pure functions behind it.

## Accessibility

- Everything outside of the layer is inert while it is open.
- The focus moves to the first `[data-tour-focus]`, or to the note. Keep the same button for all steps and it stays there. If what had it went away with its step, `go` moves it there again. Arrow keys in a field are its own. When the tour ends, move it back to what opened it.
- A step that asks for something first: while `[data-tour-focus]` is `disabled` or `aria-disabled`, the arrow key and a press beside the note do not go on, and the note has the focus.
- With reduced motion light and note are there at once.
