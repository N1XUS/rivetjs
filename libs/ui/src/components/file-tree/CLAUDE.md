# libs/ui/src/components/file-tree

> **Keep this file current:** ALWAYS update this CLAUDE.md in the same change whenever code in this directory changes (APIs, layout, commands, invariants, gotchas).

`@rivetjs/ui/file-tree`: files and folders to unfold, choose from and drag, on `@rivetjs/cdk/tree`. Rivet-authored.

## Files

| File                     | What                                                                |
| ------------------------ | ------------------------------------------------------------------- |
| `file-tree.tsx`          | root, Item, Section, Header                                         |
| `use-file-tree-drag.tsx` | `useFileTreeDrag`: drag and drop for files kept in `createTreeData` |
| `index.ts`               | exports only                                                        |

## Markup

| Part    | Element                                                                                                                                      |
| ------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| root    | cdk `Tree`, `data-slot=file-tree`, `data-size`, `data-guide-lines` (`always`, `hover`, `none`), `data-reduce-motion`                         |
| Item    | cdk `TreeItem[data-slot=file-tree-item]` > `div[data-slot=file-tree-item-content]`                                                           |
| in Item | in this order: drag handle (`Button slot=drag`), indent, arrow (`Button slot=chevron`) or its spacer, `Checkbox slot=selection`, icon, title |
| Section | cdk `TreeSection`, `role=rowgroup`, `data-slot=file-tree-section`                                                                            |
| Header  | cdk `TreeHeader`, `data-slot=file-tree-section-header`, names the rows of its section                                                        |

## Invariants

- Keys, selection, unfolding and dragging belong to the cdk. Guide lines are CSS only: a gradient over the indent, from `--tree-item-level`.
- The checkbox stands in a row only while rows can be chosen with `selectionBehavior` `toggle`.
- Rows move with `@rivetjs/cdk/list-motion`, one mark follows the pointer (`@rivetjs/cdk/row-mark`), and a new icon of a folder fades in over the old one (`utils/swap-icons.ts`). Without a script the rows show their own hover background.
- The motion attributes stand before the rest attributes: an app can replace them.
- `useFileTreeDrag`: a folder is a node whose `children` is a list. A row never goes into itself or into something inside of it. `onMove` runs after the data moved.
- A section without a `Header` needs an `aria-label`.

## Tests

- `libs/ui/tests/file-tree{,.server}.test.tsx`; Chromium `libs/ui/tests-components/file-tree.test.ts`; pages: ui-docs `file-tree-*`.
