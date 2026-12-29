---
title: Swipe actions
description: "A list row that slides aside and shows actions, with a long swipe and a gap that closes."
template: guide
status: experimental
related: [foundations/gestures, foundations/swipe-reply, foundations/pull-to-refresh]
---

`attachSwipeActions` gives a row of your own markup the gesture. For a styled row, use [`SwipeActions`](https://ui.rivetjs.severyn.pro/components/swipe-actions/) from `@rivetjs/ui`.

## Markup

The parts are found by attribute.

```html
<div data-swipe-actions class="row">
  <div data-swipe-side="start">
    <button data-swipe-action class="action"><span data-swipe-action-label class="label">Pin</span></button>
  </div>
  <div data-swipe-side="end">
    <button data-swipe-action class="action"><span data-swipe-action-label class="label">Delete</span></button>
  </div>
  <div data-swipe-content class="content">Nora Berg</div>
</div>
```

```css
.row {
  position: relative;
  isolation: isolate;
  /* Not hidden: a hidden row scrolls to an action that gets the focus. */
  overflow: clip;
  /* The page stays still on the very first swipe. */
  touch-action: pan-y;
}
.content {
  position: relative;
  z-index: 1;
  background: white;
}
/* Each action is as wide as the row and waits outside of it. */
.action {
  position: absolute;
  inset: 0;
}
[data-swipe-side="start"] > .action {
  transform: translate3d(-100%, 0, 0);
}
[data-swipe-side="end"] > .action {
  transform: translate3d(100%, 0, 0);
}
/* The label is a box as wide as an open action, at its inner edge. */
.label {
  position: absolute;
  inset-block: 0;
  width: 68px;
  display: grid;
  place-content: center;
}
[data-swipe-side="start"] .label {
  inset-inline-end: 0;
}
[data-swipe-side="end"] .label {
  inset-inline-start: 0;
}
```

For right to left pages swap the two transforms.

An action is 68 px wide. For another width set `--swipe-actions-size` on the row or around it, in px, and give the labels the same width.

## Attach

```tsx check
import { attachSwipeActions, type SwipeActionsController } from "@rivetjs/cdk/swipe-actions";
import { onCleanup } from "@rivetjs/reactivity";
import { clientEffect, ref } from "@rivetjs/runtime/dom";

export function Row(props: { name: string; onDelete: () => void }) {
  const row = ref<HTMLDivElement>();
  let swipe: SwipeActionsController | undefined;
  const attach = () => (swipe ??= attachSwipeActions(row()!, {}));
  clientEffect(() => void attach(), { when: "interaction" });
  onCleanup(() => swipe?.destroy());
  return (
    <div
      ref={row}
      data-swipe-actions=""
      onPointerDown={(event) => attach().press(event)}
      onFocusIn={(event) => attach().focus(event)}
      onKeyDown={(event) => attach().key(event)}
    >
      <div data-swipe-side="end">
        <button type="button" data-swipe-action="" onClick={(event) => attach().act(event.currentTarget, props.onDelete, { isDismissing: true })}>
          <span data-swipe-action-label="">Delete</span>
        </button>
      </div>
      <div data-swipe-content="">{props.name}</div>
    </div>
  );
}
```

The handlers make the first touch count on a page that has run nothing yet. See [the first touch of a page](/foundations/gestures/#the-first-touch-of-a-page).

## Options

| Option                 | Default | Behavior                                                                   |
| ---------------------- | ------- | -------------------------------------------------------------------------- |
| `isDisabled`           | `false` | No swiping. An action that gets the keyboard focus still opens the row.    |
| `allowsFullSwipe`      | `true`  | A long swipe clicks the outer action: the first of start, the last of end. |
| `isSilent`             | `false` | No vibration at the mark.                                                  |
| `onOpenChange(side)`   | -       | `"start"`, `"end"` or `null`.                                              |
| `onProgress(progress)` | -       | `0` closed, `1` start open, `-1` end open. Also writes `--swipe-progress`. |

Options are read when they are needed, so getters stay live. `onProgress` is read once.

## Controller

| Member                                       | Behavior                                                                                                                                                                                   |
| -------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `side`                                       | The open side.                                                                                                                                                                             |
| `open(side)`, `close()`                      | One row per page is open: opening one closes the other.                                                                                                                                    |
| `act(action, run, { isDismissing })`         | Runs an action and closes the row. With `isDismissing` the row leaves, the rows below close the gap, then `run` removes it from your data. If it is still there after that, it comes back. |
| `press(event)`, `focus(event)`, `key(event)` | For the handlers above.                                                                                                                                                                    |
| `destroy()`                                  | Removes listeners and styles.                                                                                                                                                              |

## State

| Attribute      | Behavior                                                       |
| -------------- | -------------------------------------------------------------- |
| `data-open`    | `start` or `end`.                                              |
| `data-swiping` | From the first move until closed. Put `will-change` here.      |
| `data-armed`   | The finger is past the mark: letting go runs the outer action. |

## Accessibility

- Actions are real buttons. Focus opens their side, Escape closes it.
- After a dismissal focus goes to the row that took the place.
- A dismissed row that is put back into the same list, as an undo does, opens the gap and slides in from the side it left to: attach the new element, and it is recognised by the text in its `[data-swipe-content]`.
- Name the row in the label of an action: "Delete Nora Berg".
