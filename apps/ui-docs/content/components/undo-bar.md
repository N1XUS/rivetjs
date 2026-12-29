---
title: UndoBar
description: "A deleted row folds into a small bar where it was. Undo it before the clock runs out."
template: reference
status: experimental
related: [components/toast, components/swipe-actions, components/list-view, components/hold-button]
---

Use it instead of "Are you sure?" for things that can be taken back: a file, a message, an item in the basket. The row folds into a bar right where it was, so nobody has to look for the undo in a corner. For something that cannot wait or cannot be undone, ask before it happens: [HoldButton](/components/hold-button/) or [AlertDialog](/components/alert-dialog/).

## Usage

```tsx
import { UndoBar } from "@rivetjs/ui/undo-bar";
```

::example{id=undo-bar-files}

`onCommit` is where the row is deleted for real. Until then nothing has happened, so "Undo" needs no request.

## Anatomy

```tsx
import { UndoBar } from "@rivetjs/ui/undo-bar";

export default () => (
  <UndoBar
    announcement="Lamp sketches deleted"
    bar={() => (
      <UndoBar.Bar>
        <UndoBar.Ring />
        <UndoBar.Label />
        <UndoBar.Undo />
        <UndoBar.Commit />
      </UndoBar.Bar>
    )}
  >
    <UndoBar.Content>
      Lamp sketches
      <UndoBar.Trigger aria-label="Delete Lamp sketches" />
    </UndoBar.Content>
    <UndoBar.Error />
  </UndoBar>
);
```

Without `bar` it has `Ring`, `Label` and `Undo`. Without `UndoBar.Error` a line below the row says `labels.failed`.

## Examples

### When Deleting Fails

::example{id=undo-bar-inbox}

Return a promise from `onCommit`. When it is rejected, the row comes back and says why with `labels.failed`, a text or a function that gets the reason.

### Controlled

::example{id=undo-bar-plan}

`isDeleted` takes a signal. Set it to fold rows from another button, several at once if you like. With `duration={Infinity}` the bars wait until you end it.

### Your Own Trigger

::example{id=undo-bar-own-trigger}

`useUndoBar()` works in every part of your own inside the row.

### Custom Bar

::example{id=undo-bar-custom-bar}

### Custom Error

::example{id=undo-bar-custom-error}

### In a Basket

::example{id=undo-bar-basket}

## Customization

### Tailwind CSS

::example{id=undo-bar-custom-styles}

### Global CSS

```css
@layer components {
  .undo-bar {
    --undo-bar-background: var(--surface);
    --undo-bar-radius: 12px;
  }

  .undo-bar__time {
    stroke: var(--color-violet-600);
  }
}
```

The row sets these variables on itself, so a value on a parent does not reach it.

## Decisions

- `onCommit` runs exactly once for each deletion that was not taken back: when the time is over, when the person leaves the page, or when the row is taken out of the page first. For the second case use a request that survives the page, such as `fetch` with `keepalive: true`.
- The clock stands still while the pointer or the keyboard focus is on the bar, and in a hidden tab.
- Every row has a clock of its own. Three deleted rows are three bars.
- When `onCommit` runs, the row is gone from view already. Take it out of your list there.
- `onDeletedChange` is about the row: folded or back. `onStateChange` follows every step, for a log or a sound.
- When the words or parts of the bar change while it waits, its surface takes the new width at once.
- "Try again" after a failure folds the row again: the clock starts anew and it can still be taken back.

## Styling Reference

### CSS Classes

- `.undo-bar` - The root.
- `.undo-bar__skin` - The surface that folds from the row into the bar.
- `.undo-bar__content`, `.undo-bar__trigger` - The row and its delete button.
- `.undo-bar__pill`, `.undo-bar__label`, `.undo-bar__undo`, `.undo-bar__commit` - The bar.
- `.undo-bar__ring`, `.undo-bar__track`, `.undo-bar__time` - The clock.
- `.undo-bar__error` - Your own message after a failure.
- `.undo-bar__status` - What a screen reader hears; visible after a failure.

### CSS Variables

- `--undo-bar-background` - Surface of the row and the bar.
- `--undo-bar-radius` - Corners of the row.

### Data Attributes

- `[data-state]` - `idle`, `pending`, `gone` or `failed`.
- `[data-timeless]` - No clock.
- `[data-slot]`: `undo-bar`, `undo-bar-content`, `undo-bar-trigger`, `undo-bar-pill`, `undo-bar-ring`, `undo-bar-label`, `undo-bar-undo`, `undo-bar-commit`, `undo-bar-error`, `undo-bar-status`.

## API Reference

See the [full module API](/api/rivetjs/ui/undo-bar/) for every named export and prop type.

### UndoBar

| Prop              | Type                                             | Default          | Description                                                       |
| ----------------- | ------------------------------------------------ | ---------------- | ----------------------------------------------------------------- |
| `isDeleted`       | `boolean \| Signal<boolean> \| () => boolean`    | -                | The row is folded. A signal is written too                        |
| `onDeletedChange` | `(isDeleted: boolean) => void`                   | -                | The row folds or comes back                                       |
| `duration`        | `number`                                         | `5000`           | How long the bar waits, in ms. `Infinity` has no clock            |
| `onCommit`        | `() => unknown`                                  | -                | Delete it for real. A rejected promise brings the row back        |
| `onUndo`          | `() => void`                                     | -                | Taken back with the button                                        |
| `announcement`    | `string`                                         | `labels.deleted` | What a screen reader hears. In a list, say which one              |
| `onStateChange`   | `(state: UndoBarState, error?: unknown) => void` | -                | Every change: `idle`, `pending`, `gone`, `failed` with the reason |
| `bar`             | `(bar: UndoBarControls) => Content`              | -                | An `UndoBar.Bar` with your own parts                              |
| `labels`          | `Partial<UndoBarLabels>`                         | -                | The words, see below                                              |

### UndoBar.Content

The row as it always was. It takes `div` attributes.

### UndoBar.Trigger

The delete button: an [icon button](/components/button/) with a bin, or your own children. Give it a name with the thing in it.

### UndoBar.Bar, Ring, Label, Undo, Commit

`Bar` takes `div` attributes, `Undo` and `Commit` those of a [Button](site:cdk/components/button/). `Label`, `Undo` and `Commit` show the words of `labels`, or their children. `Commit` deletes at once.

### UndoBar.Error

Stands below the row while a deletion has failed. A function child gets:

| Member      | Type      | Description                           |
| ----------- | --------- | ------------------------------------- |
| `error()`   | `unknown` | What `onCommit` was rejected with     |
| `retry()`   | `void`    | Folds the row again                   |
| `dismiss()` | `void`    | Takes the message away, the row stays |

### useUndoBar

For parts of your own inside an `UndoBar`. The `bar` function gets the same.

| Member     | Type                                        | Description                        |
| ---------- | ------------------------------------------- | ---------------------------------- |
| `state()`  | `"idle" \| "pending" \| "gone" \| "failed"` | Where the row is                   |
| `error()`  | `unknown`                                   | The reason of a failure            |
| `remove()` | `void`                                      | Folds the row and starts the clock |
| `undo()`   | `void`                                      | Takes it back                      |
| `commit()` | `void`                                      | Deletes it now                     |

### Labels

| Label     | Default                             | Description                                |
| --------- | ----------------------------------- | ------------------------------------------ |
| `deleted` | `"Deleted"`                         | Text of the bar                            |
| `undo`    | `"Undo"`                            | Text of the button                         |
| `commit`  | `"Delete now"`                      | Text of `UndoBar.Commit`                   |
| `failed`  | `"Could not delete it. Try again."` | A text, or a function that gets the reason |

For your own markup, use [`attachUndoBar`](site:cdk/foundations/undo-bar/).

## Accessibility

- Deleted with the keyboard, the focus goes to Undo and the clock waits there. Undo gives it back to the delete button, or to the control that had it. When the row is gone, the next row gets it.
- `announcement` is said once when the row folds.
- Five seconds are short. The clock stops as soon as somebody gets to the bar (WCAG 2.2.1); where deleting has consequences, use a longer `duration` and another way to restore.
- With reduced motion the row and the bar change places without folding.

## Related Components

- [Toast](/components/toast/): Messages in a corner of the page.
- [SwipeActions](/components/swipe-actions/): Delete with a swipe, then fold the row by setting `isDeleted`.
- [HoldButton](/components/hold-button/): Confirms before it happens.
- [Card](/components/card/): Rows in a card keep its round corners.
