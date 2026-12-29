---
title: SelectGrid
description: "A photo grid: hold and sweep to select, pinch to change the size of the items."
template: reference
status: experimental
related: [components/action-bar, components/masonry, components/hold-menu, components/toast]
---

Use it where people pick many pictures at once: a photo library, an upload, a product catalogue. A tap selects one, a sweep selects a row, and nobody has to turn on a selection mode first. For pictures of different heights, use [Masonry](/components/masonry/).

## Usage

```tsx
import { SelectGrid } from "@rivetjs/ui/select-grid";
```

::example{id=select-grid-basic}

Hold an item, or swipe sideways. From there on every item under the finger joins. Start on a selected one and the sweep takes items out.

## Anatomy

```tsx
import { SelectGrid } from "@rivetjs/ui/select-grid";

export default () => (
  <SelectGrid aria-label="Photos">
    <SelectGrid.Heading>December</SelectGrid.Heading>
    <SelectGrid.Item id="pine">
      {() => (
        <>
          <SelectGrid.Media>
            <img src="/pine.jpg" alt="Pine forest" />
          </SelectGrid.Media>
          <SelectGrid.Check />
        </>
      )}
    </SelectGrid.Item>
  </SelectGrid>
);
```

With a picture as the child, an item brings `Media` and `Check` itself. `id` is the key in `selectedKeys`, the `alt` of the picture is the name of the item.

## Examples

### Open with a Tap

::example{id=select-grid-open}

With `onAction` a tap opens and a hold starts the selection. While something is selected, a tap selects.

### Number of Columns

::example{id=select-grid-columns}

Two fingers change the number of columns between `minColumns` and `maxColumns`. Your own buttons get the same movement: change `columns`.

### Controlled

::example{id=select-grid-controlled}

`selectedKeys` takes a signal of a `Set`, or a set or list with `onSelectionChange`.

### Disabled

::example{id=select-grid-disabled}

### Headings

::example{id=select-grid-headings}

`useSelectGrid()` gives parts of your own the selection and the actions of the grid around them.

### Custom Item

::example{id=select-grid-custom-item}

### Photo Library

::example{id=select-grid-library}

The bar is an [ActionBar](/components/action-bar/), Undo comes from a [Toast](/components/toast/). Leave room below the grid, or the bar covers the last row.

## Customization

### Tailwind CSS

::example{id=select-grid-custom-styles}

### Global CSS

```css
@layer components {
  .select-grid {
    --select-grid-item-radius: 0;
    gap: 1px;
  }

  .select-grid__check {
    background: var(--color-violet-600);
  }
}
```

The grid sets `--select-grid-item-radius` on itself, so a value on a parent does not reach it.

## Decisions

- The selection changes while the finger is still down, so a count can follow. A second finger gives back what the sweep had selected: it was a pinch.
- The page stays still during a sweep. Near the upper or lower edge it scrolls on.
- When you remove items from the data, take their keys out of `selectedKeys` too.
- A selected item vibrates shortly on phones that can. `isSilent` turns that off.
- An item that is a [HoldMenu](/components/hold-menu/) does not work: both start with a hold.

## Styling Reference

### CSS Classes

- `.select-grid` - The grid.
- `.select-grid__item` - One square.
- `.select-grid__media` - Around the picture. Gets smaller when selected.
- `.select-grid__check` - The check mark in the corner.
- `.select-grid__heading` - A line across all columns.

### CSS Variables

- `--select-grid-columns` - Items in a row. Set by the component.
- `--select-grid-item-radius` - Corners of an item.

### Data Attributes

- `[data-selecting]` on the grid - A finger selects.
- `[aria-pressed="true"]` on an item - Selected.
- `[data-key]` on an item - Its `id`.
- `[data-slot]`: `select-grid`, `select-grid-item`, `select-grid-media`, `select-grid-check`, `select-grid-heading`.

## API Reference

See the [full module API](/api/rivetjs/ui/select-grid/) for every named export and prop type.

### SelectGrid

| Prop                  | Type                                              | Default | Description                                 |
| --------------------- | ------------------------------------------------- | ------- | ------------------------------------------- |
| `aria-label`          | `string`                                          | -       | What the pictures are                       |
| `selectedKeys`        | `Iterable<string> \| Signal<ReadonlySet<string>>` | -       | The selected ids                            |
| `defaultSelectedKeys` | `Iterable<string>`                                | -       | Selected at the start                       |
| `onSelectionChange`   | `(keys: ReadonlySet<string>) => void`             | -       | An item joined or left, also during a sweep |
| `onAction`            | `(id: string) => void`                            | -       | A tap while nothing is selected, and Enter  |
| `columns`             | `number \| Signal<number>`                        | -       | Items in a row                              |
| `defaultColumns`      | `number`                                          | `4`     | Items in a row at the start                 |
| `onColumnsChange`     | `(columns: number) => void`                       | -       | A pinch or a key asks for another number    |
| `minColumns`          | `number`                                          | `3`     | The largest items                           |
| `maxColumns`          | `number`                                          | `6`     | The smallest items                          |
| `isDisabled`          | `boolean`                                         | `false` | Nothing can be selected, opened or resized  |
| `isSilent`            | `boolean`                                         | `false` | No vibration                                |

### SelectGrid.Item

| Prop         | Type                            | Default | Description                                                                         |
| ------------ | ------------------------------- | ------- | ----------------------------------------------------------------------------------- |
| `id`         | `string`                        | -       | The key in `selectedKeys`                                                           |
| `children`   | `Content \| (state) => Content` | -       | A picture, and badges with a position of their own. A function draws the whole item |
| `isDisabled` | `boolean`                       | `false` | Cannot be selected or opened                                                        |

A function child of `Item` or `Check` gets:

| Member         | Type      | Description                                                  |
| -------------- | --------- | ------------------------------------------------------------ |
| `isSelected()` | `boolean` | It is selected                                               |
| `position()`   | `number`  | Place in the selection, from 0. `-1` when it is not selected |
| `isDisabled()` | `boolean` | The item or the whole grid is disabled                       |

### SelectGrid.Media, SelectGrid.Check, SelectGrid.Heading

`Media` stands around the picture and gets smaller when it is selected. `Check` takes something in place of the check mark, or a function. `Heading` takes `level`, `2` to `6`, `3` by default.

### useSelectGrid

For parts of your own inside a `SelectGrid`.

| Member                   | Type                  | Description                                           |
| ------------------------ | --------------------- | ----------------------------------------------------- |
| `selectedKeys()`         | `ReadonlySet<string>` | The selection, in the order it was made               |
| `isSelected(id)`         | `boolean`             | The item is selected                                  |
| `toggle(id)`             | `void`                | Selects an item, or takes it out                      |
| `selectAll()`, `clear()` | `void`                | Everything, or nothing                                |
| `columns()`              | `number`              | Items in a row                                        |
| `setColumns(columns)`    | `void`                | Another number, between `minColumns` and `maxColumns` |

For your own markup, use [`attachSelectGrid`](site:cdk/foundations/select-grid/).

## Accessibility

- Items are toggle buttons in a named group. Space and Enter select. With `onAction`, Enter opens and Space selects.
- The grid is one stop for the Tab key. Arrow keys, Home and End move, up and down also over a heading; with Shift they select from where you started.
- Control or Command + A selects everything, Escape nothing.
- `+` makes the items larger, `-` smaller. A pinch on a trackpad works too. Add buttons when size matters, as in the last example.
- With reduced motion items are at their new places at once.
- With right to left text the left and right arrows are swapped.

## Related Components

- [Masonry](/components/masonry/): Pictures of different heights, with selection.
- [ActionBar](/components/action-bar/): Actions for the selection.
- [CardDeck](/components/card-deck/): One picture after another.
- [Toast](/components/toast/): Undo after a delete.
