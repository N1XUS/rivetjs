---
title: List motion
description: "@rivetjs/cdk/list-motion moves rows, options and tags to their new places after a sort, a filter, a delete or an undo. Rows out of view are left alone."
template: guide
status: experimental
related: [components/table, components/data-grid, foundations/flip]
---

`@rivetjs/cdk/list-motion` moves rows to their new places when a list changes. A row that closes takes its place with it, a row that opens pushes the others down, and rows that touch keep touching on the whole way, also when the next change comes half way. The styled `Table`, `DataGrid`, `ListBox`, `ComboBox`, `Autocomplete`, `Select`, `TagGroup` and `FileTree` of `@rivetjs/ui` use it already. Apps that do not import it pay nothing.

## Import

```ts
import { attachListMotion, type ListMotionController, type RowsChange } from "@rivetjs/cdk/list-motion";
```

## API

| Export | Signature | Notes |
| --- | --- | --- |
| `attachListMotion` | `({ frame?, isDisabled? }?) → ListMotionController` | One per list. Options are read at every change, so getters work. |
| `ListMotionController` | `{ before(change), finish(), isMoving, destroy() }` | `finish()` puts everything at its place at once. |
| `RowsChange` | `{ rows, from?, to?, isQuick? }` | `rows` = the element with the rows; `from` / `to` = all rows before and after, in order, as objects with a `key`. |

`frame` is the card around the list: its edges, and what stands between the rows and them, follow the rows. Without it every box around the list that has a colour, a border or a shadow is one. `null`: none.

## With `Table` and `DataGrid`

Both call `beforeRowsChange` right before their rows change:

```tsx
const motion = attachListMotion();

<DataGrid aria-label="Orders" data={orders} columns={columns} beforeRowsChange={motion.before} />;
```

`TableBody`, `ListBox`, `TagList` and `Tree` take the same prop. It works for plain and for virtualized rows, and for those in sections.

## Tags, chips, swatches

Items that stand next to each other and wrap have a module of their own:

```tsx
import { attachWrapMotion } from "@rivetjs/cdk/list-motion/wrap";

const motion = attachWrapMotion();

<TagList items={tags} beforeRowsChange={motion.before}>
  {(tag) => <Tag id={tag.id}>{tag.name}</Tag>}
</TagList>;
```

`attachWrapMotion({ frame?, isDisabled? })` returns the same controller. An item that leaves shrinks and fades, its neighbours close up one after the other. An item that changes lines goes out at one end and comes in at the other. One that leaves a list and arrives in another in the same change flies across.

## Tags in one line

For a field that must not get higher: tags without room fold into a counter, the newest stay in sight. `ComboBox`, `Select` and `Autocomplete` of `@rivetjs/ui` use it.

```ts
import { attachFoldMotion } from "@rivetjs/cdk/list-motion/fold";

const motion = attachFoldMotion(row);
motion.before(); // right before tags come or go
```

| Attribute | On |
| --- | --- |
| `data-fold-item="key"` | the place of a tag; never moves, the script measures it |
| `data-fold-tag` > `data-fold-body` > `data-fold-words` | the tag: two windows that cut it at both ends, so its corners stay round, and the words |
| `data-fold-count` > `data-fold-number` | the counter each place brings, and the number that rolls |

- Your styles decide what folds: the line wraps backwards (`flex-flow: row-reverse wrap`, `order: -index`) and is cut below. So the first picture needs no script.
- An input right after the line is pushed along; typed words turn into the tag where they stand.

## With your own list

Rows carry their key in `data-key`. Call `before` in the task that changes them:

```ts
motion.before({ rows: list, from: before, to: after });
renderRows(after);
```

## Your styles

Nothing about sizes, fonts, colours or corners is in the code. It is read from your elements at every change, so any row height, gap, border, `zoom` or direction works. Leaving rows are your own elements in a copy of the list that has the same classes. Styles keyed on an `id` do not reach that copy.

## What moves

- Only rows whose old or new place is in view, inside every scroll box and inside the window. In a table with 1,000 plain rows about 15 of them move. A list below the window does not move at all.
- **A row that leaves** closes where it was. What you see is a copy that nobody can focus, press or send with a form.
- **The page around the list**: what stands below its card (or below a list without one) goes along with the edge, and so does what stands above when the page is centred. Only the elements next to the list and next to the boxes around it that are in view, and only those the layout has really moved: another column, something fixed or a bar that sticks stays where it is. An element whose own `transform` is animated at that moment is left alone.
- **A sort**: rising rows fly one after the other, on top. Rows that fall far are already at their new places.
- **The last row and the line that says there is none** change places like any two rows.
- **Another page, the first rows, a dropped row** (a change inside a `drop` event, or `isQuick`): at their places at once.
- **Live data** moves at most once in 1.5 s, unless somebody pressed something.
- **Reduced motion**: nothing travels, new and moved rows fade in.
