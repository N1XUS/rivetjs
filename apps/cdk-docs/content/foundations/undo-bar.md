---
title: Undo bar
description: "A deleted row folds into a bar with Undo and a clock, and commits exactly once."
template: guide
status: experimental
related: [foundations/gestures, foundations/swipe-actions]
---

`attachUndoBar` gives a row of your own markup a second chance. For a styled one, use [`UndoBar`](https://ui.rivetjs.severyn.pro/components/undo-bar/) from `@rivetjs/ui`.

## Markup

The parts are found by attribute.

```html
<li>
  <div data-undo-bar data-state="idle" class="row">
    <div data-undo-skin class="skin"></div>
    <div data-undo-content class="content">Harbour photos <button data-undo-trigger>Delete</button></div>
    <div data-undo-pill class="pill">
      <svg viewBox="0 0 20 20" aria-hidden="true"><circle data-undo-ring cx="10" cy="10" r="8" fill="none" stroke="currentColor" /></svg>
      Deleted <button data-undo-button>Undo</button>
    </div>
    <p data-undo-status role="status"></p>
  </div>
</li>
```

The controller sets `data-state` and plays the way between two states. What a state looks like at rest is CSS:

```css
.row {
  position: relative;
  isolation: isolate;
}
.row[data-state="pending"] {
  height: 44px;
}
.row[data-state="gone"] {
  display: none;
}
.skin {
  position: absolute;
  inset: 0;
  z-index: -1;
  border-radius: 18px;
  background: whitesmoke;
}
/* Keeps its own height while the row is lower. */
.row[data-state="pending"] .content {
  position: absolute;
  inset: 0 0 auto;
  visibility: hidden;
}
.pill {
  position: absolute;
  top: 0;
  left: 50%;
  height: 44px;
  width: max-content;
  transform: translateX(-50%);
  visibility: hidden;
}
.row[data-state="pending"] .pill {
  visibility: visible;
}
```

The words in the bar may change while it waits: the surface follows its width. `data-undo-ring` and `data-undo-button` are optional.

## Attach

```tsx check
import { attachUndoBar, type UndoBarController } from "@rivetjs/cdk/undo-bar";
import { onCleanup } from "@rivetjs/reactivity";
import { ref } from "@rivetjs/runtime/dom";
import type { Content } from "@rivetjs/runtime/jsx-runtime";

export function Row(props: { children: Content; onDelete: () => Promise<unknown> }) {
  const root = ref<HTMLDivElement>();
  let bar: UndoBarController | undefined;
  const attach = () => (bar ??= attachUndoBar(root()!, { onCommit: () => props.onDelete(), errorMessage: "Could not delete it. Try again." }));
  const press = (event: MouseEvent) => {
    const { target } = event;
    if (!(target instanceof Element)) return;
    if (target.closest("[data-undo-trigger]")) attach().remove();
    else if (target.closest("[data-undo-button]")) attach().undo();
  };
  onCleanup(() => bar?.destroy());
  return (
    <div ref={root} data-undo-bar="" data-state="idle" onClick={press}>
      {props.children}
    </div>
  );
}
```

## Options

| Option                         | Default | Behavior                                                                                     |
| ------------------------------ | ------- | -------------------------------------------------------------------------------------------- |
| `duration`                     | `5000`  | How long the bar waits, in ms. `Infinity` has no clock.                                      |
| `onCommit()`                   | -       | Delete it for real. Return a promise: when it is rejected, the row comes back as `"failed"`. |
| `onUndo()`                     | -       | Taken back with the button in the bar.                                                       |
| `onStateChange(state, error?)` | -       | `"idle"`, `"pending"`, `"gone"` or `"failed"`.                                               |
| `announcement`                 | -       | Written into the status when the row folds.                                                  |
| `errorMessage`                 | -       | Written into the status when `onCommit` failed. A text, or a function that gets the reason.  |

## Controller

| Member      | Behavior                                                                  |
| ----------- | ------------------------------------------------------------------------- |
| `state`     | Where the row is.                                                         |
| `remove()`  | Folds the row and starts the clock.                                       |
| `undo()`    | Unfolds it. A row that is gone already is shown again.                    |
| `commit()`  | Does not wait any longer.                                                 |
| `dismiss()` | Takes the message of a failed deletion away: `"failed"` becomes `"idle"`. |
| `destroy()` | Removes listeners and styles. A deletion that still waits is committed.   |

## Exactly once

`onCommit` runs once for each deletion that was not taken back: when the clock is at zero and the row has left, when the page is left, or when the row is destroyed while it waits. For the second case send a request that survives the page, for example `fetch` with `keepalive: true`.

The clock stands still while the pointer is over the bar, while the keyboard focus is in it, and while the tab is hidden.

## Accessibility

- Deleted with the keyboard, the focus moves to Undo, back to `data-undo-trigger` after Undo (without one, to the control that had it, else to the first in the row), and to the next row when this one is gone.
- With reduced motion the states change without folding. The clock still runs.
