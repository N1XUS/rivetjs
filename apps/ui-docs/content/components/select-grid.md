---
title: SelectGrid
description: "A photo grid: hold and sweep to select, pinch to change the size of the items."
template: reference
status: experimental
related: [components/action-bar, components/masonry, components/hold-menu, components/toast]
---

Use it where people pick many pictures at once: a photo library, an upload, a product catalogue. A tap selects one, a sweep selects a row, and nobody has to turn on a selection mode first. For pictures of different heights, use [Masonry](/components/masonry/).

## Usage

::example{id=select-grid-basic}

Hold an item, or swipe sideways. From there on every item under the finger joins. Start on a selected one and the sweep takes items out. The page stays still during the sweep; near the upper or lower edge it scrolls on.

## Anatomy

```tsx
import { SelectGrid } from "@rivetjs/ui/select-grid";

export default () => (
  <SelectGrid aria-label="Photos" defaultColumns={4}>
    <SelectGrid.Item id="pine">
      <img src="/pine.jpg" alt="Pine forest" />
    </SelectGrid.Item>
  </SelectGrid>
);
```

`id` is the key in `selectedKeys`. The `alt` of the picture is the name of the item.

## Examples

### Photo library

::example{id=select-grid-library}

Put what can be done with the selection into an [ActionBar](/components/action-bar/). Its prefix is a live region, so the count is read out as it changes. Leave room below the grid, or the bar covers the last row.

### Number of columns

::example{id=select-grid-columns}

Two fingers change the number of columns between `minColumns` and `maxColumns`. The items move to their new places and the one between the fingers stays where it is. Your own buttons get the same movement: change `columns`.

## Selection

`selectedKeys` takes a signal of a `Set`, or a set or list with `onSelectionChange`. It changes while the finger is still down, so a count can follow. When you remove items from the data, take their keys out too.

A second finger ends the sweep and gives back what it had selected: it was a pinch.

## With other components

- [ActionBar](/components/action-bar/): What to do with the selection.
- [Toast](/components/toast/): Undo after a delete.
- [HoldMenu](/components/hold-menu/): Holds too. Do not use both on the same picture.

## Styling Reference

### CSS Classes

- `.select-grid` - The grid.
- `.select-grid__item` - One square.
- `.select-grid__media` - Around the picture. Gets smaller when selected.
- `.select-grid__check` - The check mark in the corner.

### CSS Variables

- `--select-grid-columns` - Items in a row. Set by the component.
- `--select-grid-item-radius` - Corners of an item.

### Data Attributes

- `[data-selecting]` on the grid - A finger selects.
- `[aria-pressed="true"]` on an item - Selected.
- `[data-key]` on an item - Its `id`.
- `[data-slot]`: `select-grid`, `select-grid-item`, `select-grid-media`, `select-grid-check`.

## API Reference

See the [full module API](/api/rivetjs/ui/select-grid/) for every named export and prop type.

### SelectGrid

| Prop                  | Type                                              | Default | Description                                 |
| --------------------- | ------------------------------------------------- | ------- | ------------------------------------------- |
| `aria-label`          | `string`                                          | -       | What the pictures are                       |
| `selectedKeys`        | `Iterable<string> \| Signal<ReadonlySet<string>>` | -       | The selected ids                            |
| `defaultSelectedKeys` | `Iterable<string>`                                | -       | Selected at the start                       |
| `onSelectionChange`   | `(keys: ReadonlySet<string>) => void`             | -       | An item joined or left, also during a sweep |
| `columns`             | `number \| Signal<number>`                        | -       | Items in a row                              |
| `defaultColumns`      | `number`                                          | `4`     | Items in a row at the start                 |
| `onColumnsChange`     | `(columns: number) => void`                       | -       | A pinch or a key asks for another number    |
| `minColumns`          | `number`                                          | `3`     | The largest items                           |
| `maxColumns`          | `number`                                          | `6`     | The smallest items                          |
| `isDisabled`          | `boolean`                                         | `false` | Nothing can be selected or resized          |
| `isSilent`            | `boolean`                                         | `false` | No vibration                                |

### SelectGrid.Item

| Prop         | Type      | Default | Description                                        |
| ------------ | --------- | ------- | -------------------------------------------------- |
| `id`         | `string`  | -       | The key in `selectedKeys`                          |
| `children`   | `Content` | -       | A picture, and badges with a position of their own |
| `isDisabled` | `boolean` | `false` | Cannot be selected                                 |

For your own markup, use [`attachSelectGrid`](https://cdk.rivetjs.severyn.pro/foundations/select-grid/).

## Accessibility

- Items are toggle buttons in a named group. Space and Enter select.
- The grid is one stop for the Tab key. Arrow keys, Home and End move; with Shift they select from where you started.
- Control or Command + A selects everything, Escape nothing.
- `+` makes the items larger, `-` smaller. A pinch on a trackpad works too. Add buttons when size matters, as in the last example.
- With reduced motion items are at their new places at once.
- With right to left text the left and right arrows are swapped.

## Related Components

- [Masonry](/components/masonry/): Pictures of different heights, with selection.
- [ActionBar](/components/action-bar/): Actions for the selection.
- [CardDeck](/components/card-deck/): One picture after another.
