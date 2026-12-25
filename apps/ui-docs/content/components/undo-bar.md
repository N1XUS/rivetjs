---
title: UndoBar
description: "A deleted row folds into a small bar where it was. Undo it before the clock runs out."
template: reference
status: experimental
related: [components/toast, components/swipe-actions, components/list-view, components/hold-button]
---

Use it instead of "Are you sure?" for things that can be taken back: a file, a message, an item in the basket. The row folds into a bar right where it was, so nobody has to look for the undo in a corner. For something that cannot wait or cannot be undone, ask before it happens: [HoldButton](/components/hold-button/) or [AlertDialog](/components/alert-dialog/).

## Usage

::example{id=undo-bar-files}

## Anatomy

```tsx
import { UndoBar } from "@rivetjs/ui/undo-bar";

export default () => (
  <UndoBar announcement="Lamp sketches deleted" onCommit={() => fetch("/files/lamps", { method: "DELETE" })}>
    <UndoBar.Content>
      Lamp sketches
      <UndoBar.Trigger aria-label="Delete Lamp sketches" />
    </UndoBar.Content>
  </UndoBar>
);
```

`onCommit` is where the row is deleted for real. Until then nothing has happened, so "Undo" needs no request.

## Examples

### When deleting fails

::example{id=undo-bar-inbox}

Return a promise from `onCommit`. When it is rejected, the row comes back and says why with `errorLabel`.

### Deleted from outside

::example{id=undo-bar-plan}

`isDeleted` takes a signal. Set it to fold rows from another button, several at once if you like. With `duration={Infinity}` the bars wait until you end it.

### In a basket

::example{id=undo-bar-basket}

## Decisions

- `onCommit` runs exactly once for each deletion that was not taken back: when the time is over, when the person leaves the page, or when the row is taken out of the page first. For the second case use a request that survives the page, such as `fetch` with `keepalive: true`.
- The clock stands still while the pointer or the keyboard focus is on the bar, and in a hidden tab.
- Every row has a clock of its own. Three deleted rows are three bars.
- When `onCommit` runs, the row is gone from view already. Take it out of your list there.

## With other components

- [SwipeActions](/components/swipe-actions/): Delete with a swipe, then fold the row by setting `isDeleted`.
- [Toast](/components/toast/): For actions that are not about one row on this page.
- [Card](/components/card/): Rows in a card keep its round corners.

## Styling Reference

### CSS Classes

- `.undo-bar` - The root.
- `.undo-bar__skin` - The surface that folds from the row into the bar.
- `.undo-bar__content`, `.undo-bar__trigger` - The row and its delete button.
- `.undo-bar__pill`, `.undo-bar__label`, `.undo-bar__undo` - The bar.
- `.undo-bar__ring`, `.undo-bar__track`, `.undo-bar__time` - The clock.
- `.undo-bar__status` - What a screen reader hears; visible after a failure.

### CSS Variables

- `--undo-bar-background` - Surface of the row and the bar.
- `--undo-bar-radius` - Corners of the row.

### Data Attributes

- `[data-state]` - `idle`, `pending`, `gone` or `failed`.
- `[data-timeless]` - No clock.
- `[data-slot]`: `undo-bar`, `undo-bar-content`, `undo-bar-trigger`, `undo-bar-pill`, `undo-bar-status`.

## API Reference

See the [full module API](/api/rivetjs/ui/undo-bar/) for every named export and prop type.

### UndoBar

| Prop              | Type                                          | Default                             | Description                                                          |
| ----------------- | --------------------------------------------- | ----------------------------------- | -------------------------------------------------------------------- |
| `isDeleted`       | `boolean \| Signal<boolean> \| () => boolean` | -                                   | The row is folded. A signal is written too                           |
| `onDeletedChange` | `(isDeleted: boolean) => void`                | -                                   | The row folds or comes back                                          |
| `duration`        | `number`                                      | `5000`                              | How long the bar waits, in ms. `Infinity` has no clock               |
| `onCommit`        | `() => unknown`                               | -                                   | Delete it for real. A rejected promise brings the row back           |
| `onUndo`          | `() => void`                                  | -                                   | Taken back with the button                                           |
| `label`           | `string`                                      | `"Deleted"`                         | Text of the bar                                                      |
| `undoLabel`       | `string`                                      | `"Undo"`                            | Text of the button                                                   |
| `announcement`    | `string`                                      | `label`                             | What a screen reader hears. In a list, say which one                 |
| `errorLabel`      | `string`                                      | `"Could not delete it. Try again."` | Shown in the row and said when `onCommit` failed                     |

### UndoBar.Content

The row as it always was. It takes `div` attributes.

### UndoBar.Trigger

The delete button: an [icon button](/components/button/) with a bin, or your own children. Give it a name with the thing in it.

For your own markup, use [`attachUndoBar`](https://cdk.rivetjs.severyn.pro/foundations/undo-bar/).

## Accessibility

- Deleted with the keyboard, the focus goes to Undo and the clock waits there. Undo gives it back to the delete button. When the row is gone, the next row gets it.
- `announcement` is said once when the row folds.
- Five seconds are short. The clock stops as soon as somebody gets to the bar (WCAG 2.2.1); where deleting has consequences, use a longer `duration` and another way to restore.
- With reduced motion the row and the bar change places without folding.

## Related Components

- [Toast](/components/toast/): Messages in a corner of the page.
- [SwipeActions](/components/swipe-actions/): Actions behind a row.
- [HoldButton](/components/hold-button/): Confirms before it happens.
