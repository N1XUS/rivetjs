---
title: Row mark
description: "@rivetjs/cdk/row-mark puts one mark under the pointer of a menu, a list of options or a tree. It glides from row to row, instead of a background on each."
template: guide
status: experimental
related: [components/menu, components/listbox, components/tree]
---

`@rivetjs/cdk/row-mark` lays one mark under the row the pointer is on. It works for any list of rows and brings nothing else with it. The styled Dropdown and ContextMenu of `@rivetjs/ui` use it. Apps that do not import it pay nothing.

## Import

```ts
import { attachRowMark } from "@rivetjs/cdk/row-mark";
```

## API

`attachRowMark(list, options?)` returns `{ check, destroy }`. A `Menu` takes the function itself:

```tsx
import { Menu, MenuItem } from "@rivetjs/cdk/menu";
import { attachRowMark } from "@rivetjs/cdk/row-mark";

export default () => (
  <Menu className="menu" aria-label="File" rowMark={attachRowMark}>
    <MenuItem id="rename">Rename</MenuItem>
    <MenuItem id="copy">Make a copy</MenuItem>
  </Menu>
);
```

| Name | Type | Default | What it does |
| --- | --- | --- | --- |
| `options.rows` | `string` | menu items and options | Selector of the rows, for a tree `'[role="row"][data-key]'`. |
| `check()` | `() => void` | - | Call it when rows only got another place. Rows that come or leave and a list of another size are noticed. |
| `destroy()` | `() => void` | - | Takes everything back. |

## How it moves

- It has the height of its row all the way. It starts at most one row away and is there after 120 ms. Only `transform` changes.
- It stays between rows: over a separator, a gap or a header. It goes when the pointer leaves the list, and over a disabled row.
- When the pointer leaves for an open submenu, it stays on the row (`aria-haspopup` with `aria-expanded="true"`).
- When the list changes, it stays if its row is still in the same place. Otherwise it waits until the pointer moves.
- Keys put it away: the focus ring of a row is there at once. A finger does not call it.
- With reduced motion it does not glide.

## Styles

The mark is the `::before` of the list. Its place, size and corners are those of the row, in any font and with any padding. Rows need no background of their own under the pointer.

```css
.menu {
  position: relative;
  isolation: isolate;
}

.menu[data-row-mark]::before {
  content: "";
  position: absolute;
  z-index: -1;
  top: var(--rv-row-mark-top);
  left: var(--rv-row-mark-left);
  width: var(--rv-row-mark-width);
  height: var(--rv-row-mark-height);
  border-radius: var(--rv-row-mark-radius);
  background: #e8e8ec;
  opacity: 0;
}

.menu[data-row-mark="on"]::before {
  opacity: 1;
}
```

- The list has to be positioned. When it scrolls, it has to be the box that scrolls.
- `data-row-mark` is on every list with a mark, `"on"` while the mark is seen.
