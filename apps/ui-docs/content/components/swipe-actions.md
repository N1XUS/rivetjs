---
title: SwipeActions
description: "A list row that slides aside and shows actions; a long swipe runs the outer one."
template: reference
status: experimental
related: [components/swipe-reply, components/pull-to-refresh, components/list-view, components/toast]
---

Use it for the one or two things people do to a row again and again: archive, mark as read, delete. The page runs nothing for it before the first touch, and the first swipe already works.

## Usage

::example{id=swipe-actions-basic}

## Anatomy

```tsx
import { SwipeActions } from "@rivetjs/ui/swipe-actions";

export default () => (
  <SwipeActions>
    <SwipeActions.Start>
      <SwipeActions.Action color="accent">Pin</SwipeActions.Action>
    </SwipeActions.Start>
    <SwipeActions.End>
      <SwipeActions.Action color="danger" isDismissing>
        Delete
      </SwipeActions.Action>
    </SwipeActions.End>
    <SwipeActions.Content>The row</SwipeActions.Content>
  </SwipeActions>
);
```

Leave out `Start` or `End` when a side has nothing to offer: the row does not move that way.

## Examples

### Inbox with undo

::example{id=swipe-actions-inbox}

An action with `isDismissing` takes the row away: it slides out, the rows below close the gap, and `onAction` runs. Remove the row from your data there. A row that is still in the list afterwards comes back, so a failed request needs no extra code. There is no question before a delete, so offer the way back in a toast.

### The outer action

A long swipe past the mark runs the outer action: the first one of `Start`, the last one of `End`. Put the action people want most there, and nothing that cannot be undone. Turn it off with `allowsFullSwipe={false}`.

## With other components

- [Toast](/components/toast/): Undo after a dismissal.
- [SwipeReply](/components/swipe-reply/): The gesture for chat messages.
- [HoldMenu](/components/hold-menu/): More than three actions.

## Styling Reference

### CSS Classes

- `.swipe-actions` - The row. Clips its actions.
- `.swipe-actions__side` - Around the actions of one side.
- `.swipe-actions__action` - One action, as wide as the row. Colours: `--default`, `--accent`, `--success`, `--warning`, `--danger`.
- `.swipe-actions__action-label` - Icon and word, 68 px wide.
- `.swipe-actions__content` - What is on the row.

### CSS Variables

- `--swipe-actions-background` - Background of the row and its content. Must be opaque: it covers the actions.
- `--swipe-actions-action-background`, `--swipe-actions-action-foreground` - Colours of one action.
- `--swipe-progress` - `0` closed, `1` the start side open, `-1` the end side open. Set while the row moves when `onProgress` is given.

### Data Attributes

- `[data-open="start" | "end"]` on the row - The open side.
- `[data-swiping]` on the row - From the first move until it is closed.
- `[data-armed]` on the row - The finger is past the mark: letting go runs the outer action.
- `[data-slot]`: `swipe-actions`, `swipe-actions-start`, `swipe-actions-end`, `swipe-actions-action`, `swipe-actions-action-label`, `swipe-actions-content`.

## API Reference

See the [full module API](/api/rivetjs/ui/swipe-actions/) for every named export and prop type.

### SwipeActions

| Prop              | Type                                | Default | Description                                                          |
| ----------------- | ----------------------------------- | ------- | -------------------------------------------------------------------- |
| `allowsFullSwipe` | `boolean`                           | `true`  | A long swipe runs the outer action                                   |
| `isDisabled`      | `boolean`                           | `false` | No swiping. The keyboard still reaches the actions and opens the row |
| `isSilent`        | `boolean`                           | `false` | No vibration at the mark                                             |
| `onOpenChange`    | `(side: SwipeSide \| null) => void` | -       | The side that opened, `null` when closed                             |
| `onProgress`      | `(progress: number) => void`        | -       | Called while the row moves, `-1` to `1`                              |

### SwipeActions.Action

| Prop           | Type                                                          | Default     | Description                                       |
| -------------- | ------------------------------------------------------------- | ----------- | ------------------------------------------------- |
| `children`     | `Content`                                                     | -           | One short word                                    |
| `icon`         | `Content`                                                     | -           | Shown above the word                              |
| `color`        | `"default" \| "accent" \| "success" \| "warning" \| "danger"` | `"default"` | Background and text                               |
| `isDismissing` | `boolean`                                                     | `false`     | The row leaves before `onAction` runs             |
| `isDisabled`   | `boolean`                                                     | `false`     | The action does nothing, also not on a long swipe |
| `onAction`     | `() => void`                                                  | -           | Press, or a long swipe on the outer action        |

`Start`, `End` and `Content` take the props of a `div`. For your own markup, use [`attachSwipeActions`](https://cdk.rivetjs.severyn.pro/foundations/swipe-actions/).

## Accessibility

- The actions are real buttons in the page. Tab reaches them and opens the row; Escape closes it.
- Say in `aria-label` which row an action is about: "Archive Nora Berg", not "Archive".
- After a dismissal focus moves to the row that took the place.
- With reduced motion rows jump to where they end.
- Right to left: `Start` is on the right.
- Swiping is hidden. Show the same actions somewhere visible too, such as the opened message.

## Related Components

- [ListView](/components/list-view/): Rows with selection.
- [PullToRefresh](/components/pull-to-refresh/): Load the list again.
- [Toast](/components/toast/): Undo.
