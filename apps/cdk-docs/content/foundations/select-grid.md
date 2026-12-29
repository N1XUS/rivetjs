---
title: Select grid
description: "Hold and sweep to select grid items, pinch to change the columns."
template: guide
status: experimental
related: [foundations/gestures, foundations/hold-menu, foundations/swipe-actions]
---

`attachSelectGrid` gives a grid of toggle buttons a sweep, a pinch and keys. For a styled grid, use [`SelectGrid`](https://ui.rivetjs.severyn.pro/components/select-grid/) from `@rivetjs/ui`.

## Markup

```html
<div data-select-grid role="group" aria-label="Photos" class="grid" style="--select-grid-columns: 4">
  <button data-select-item data-key="pine" aria-pressed="false"><img src="/pine.jpg" alt="Pine forest" /></button>
</div>
```

```css
.grid {
  display: grid;
  grid-template-columns: repeat(var(--select-grid-columns), minmax(0, 1fr));
  gap: 4px;
  /* The page scrolls up and down; sideways and two fingers are yours. */
  touch-action: pan-y;
  user-select: none;
  /* The grid keeps the place itself when the columns change. */
  overflow-anchor: none;
}
```

The number of columns is in the `style` of the grid itself, because a change of it is what starts the movement.

A line between the items, such as a month, gets `data-select-heading` and `grid-column: 1 / -1`. It moves together with the items and the arrow keys go over it.

## Attach

```tsx check
import { attachSelectGrid, type SelectGridController } from "@rivetjs/cdk/select-grid";
import { onCleanup, signal, untrack } from "@rivetjs/reactivity";
import { clientEffect, ref } from "@rivetjs/runtime/dom";

export function Photos(props: { photos: { id: string; name: string; src: string }[] }) {
  const grid = ref<HTMLDivElement>();
  const selected = signal<ReadonlySet<string>>(new Set());
  const columns = signal(4);
  let controller: SelectGridController | undefined;
  const attach = () =>
    (controller ??= attachSelectGrid(grid()!, {
      get selectedKeys() {
        return untrack(selected);
      },
      onSelectionChange: (keys) => selected.set(keys),
      get columns() {
        return untrack(columns);
      },
      onColumnsChange: (next) => columns.set(next),
    }));
  clientEffect(() => void attach(), { when: "interaction" });
  onCleanup(() => controller?.destroy());
  return (
    <div
      ref={grid}
      role="group"
      aria-label="Photos"
      data-select-grid=""
      style={{ "--select-grid-columns": String(columns()) }}
      onPointerDown={(event) => attach().press(event)}
      onFocusIn={(event) => attach().focus(event)}
      onKeyDown={(event) => attach().key(event)}
    >
      {props.photos.map((photo) => (
        <button
          type="button"
          data-select-item=""
          data-key={photo.id}
          aria-pressed={selected().has(photo.id) ? "true" : "false"}
          onClick={(event) => attach().activate(event.currentTarget)}
        >
          <img src={photo.src} alt={photo.name} />
        </button>
      ))}
    </div>
  );
}
```

The handlers make the first touch count on a page that has run nothing yet. See [the first touch of a page](/foundations/gestures/#the-first-touch-of-a-page).

## Options

| Option                     | Default  | Behavior                                                                    |
| -------------------------- | -------- | --------------------------------------------------------------------------- |
| `selectedKeys`             | -        | The selected `data-key`s.                                                   |
| `onSelectionChange(keys)`  | -        | An item joined or left. Also called while the finger is down.               |
| `onAction(key)`            | -        | Opens an item: a click while nothing is selected, and Enter. Space selects. |
| `columns`                  | -        | Items in a row.                                                             |
| `onColumnsChange(columns)` | -        | Write the number to `--select-grid-columns`, or do not: then nothing moves. |
| `minColumns`, `maxColumns` | `3`, `6` | Where pinching stops.                                                       |
| `isDisabled`               | `false`  | Nothing can be selected or resized.                                         |
| `isSilent`                 | `false`  | No vibration.                                                               |

Options are read when they are needed, so getters stay live.

## Controller

| Member                                       | Behavior                                                  |
| -------------------------------------------- | --------------------------------------------------------- |
| `activate(item)`                             | For the click: opens the item (`onAction`) or selects it. |
| `toggle(item)`                               | Selects an item, or takes it out.                         |
| `selectAll()`, `clear()`                     | Everything, or nothing.                                   |
| `press(event)`, `focus(event)`, `key(event)` | For the handlers above.                                   |
| `destroy()`                                  | Removes listeners and stops movements.                    |

## How it behaves

- A sweep starts after a hold of 300 ms, or at once sideways. A mouse may start in any direction.
- The first item decides: if it was selected, the sweep takes items out.
- The way of the finger is checked every 8 px, so a quick sweep leaves no gaps.
- Within 56 px of the upper or lower edge of what scrolls, the grid scrolls on, faster near the edge.
- A second finger ends the sweep and restores the selection. Then every change of the distance by a quarter is one column.
- Any change of `--select-grid-columns` moves the visible items to their new places by transform and keeps one item where it is: the one between the fingers, else the focused one, else the first visible one.

`data-selecting` is on the grid during a sweep.

## Accessibility

- Arrow keys, Home and End move the focus; with Shift they select. Up and down go to the nearest item in the next row. `+` and `-` change the columns. Control or Command + A selects all, Escape nothing.
- `focus` makes the grid one stop for the Tab key. Before the first focus every item is one.
