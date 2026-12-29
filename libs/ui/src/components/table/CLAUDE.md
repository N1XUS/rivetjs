# libs/ui/src/components/table

> **Keep this file current:** ALWAYS update this CLAUDE.md in the same change whenever code in this directory changes (APIs, layout, commands, invariants, gotchas).

`@rivetjs/ui/table`: rows and columns, from parts or from `columns` and `items`. Ported from HeroUI v3.2.6 `packages/react/src/components/table` onto `@rivetjs/cdk/table`, with a second form of plain `table`, `tr`, `td` that ships no script. The form made of data and `virtualized` are ours.

## Files

| File                    | What                                                                                                                                |
| ----------------------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| `table.tsx`             | the nine parts of the `@rivet-native` line: the scripted form on the cdk, the form made of data, the choice between script and none |
| `native.tsx`            | the parts without script, and which root may take them (`isNativeTable`)                                                            |
| `table-virtualized.tsx` | the table that draws only the rows that are seen, loaded on demand                                                                  |
| `sort-header.tsx`       | SortableColumnHeader: words and arrow                                                                                               |
| `column-width.tsx`      | ResizableContainer, ColumnResizer                                                                                                   |
| `load-more.tsx`         | LoadMore, LoadMoreContent                                                                                                           |
| `context.ts`            | what root and parts share, classes per look, the counters of a table without script                                                 |
| `props.ts`              | props of all parts, the props a root hands on to its Content (`CONTENT_KEYS`)                                                       |
| `index.ts`              | exports only                                                                                                                        |

## Markup

| Part                 | Scripted                                                                                       | Without script                                             |
| -------------------- | ---------------------------------------------------------------------------------------------- | ---------------------------------------------------------- |
| root                 | `div[data-slot=table]`                                                                         | the same                                                   |
| ScrollContainer      | `div[data-slot=table-scroll-container]`                                                        | the same                                                   |
| Content              | cdk `Table` (`role=grid`), `data-slot=table-content`; `data-ui-virtualized` with `virtualized` | `table`, no id of its own making                           |
| Header, Column       | cdk parts, `data-slot=table-header` / `-column`                                                | `thead > tr > th[scope=col]`                               |
| Body                 | cdk `TableBody`, `data-slot=table-body`, `data-list-motion` when rows move                     | `tbody`                                                    |
| Row, Cell            | cdk parts, `data-slot=table-row` / `-cell`                                                     | `tr`, `td`, `th[scope=row]` in a column with `isRowHeader` |
| Footer               | `div[data-slot=table-footer]`                                                                  | the same                                                   |
| SortableColumnHeader | `span[data-direction]`, lucide arrow or a `span` around your own sign                          |                                                            |

## Invariants

- The parts named in the `// @rivet-native` line have to stay in the file of that line: the build looks nowhere else (`libs/compiler/facts-native.ts`). `native.tsx` never calls one of them, as a part called outside of a root leaves the whole family without its proof.
- The build proves a call site and passes `$native: 1`; `isNativeTable` then checks props and contexts, with the same answer on the server and in the browser.
- Order in a table without script: columns before body (they note which one names the row), and the counter of cells back to 0 before the cells of a row.
- The form of the root (`columns` or a name, or parts) is decided once. `columns` and `items` stay live.
- `children` of a Column made of data goes in as a prop: as a JSX child it would become an accessor.
- `TableRoot` has one signature per form: in one for all TypeScript gives up (TS2590).
- The class of a virtualized table goes in as `composed`: under the name `class` the build would ship the code that merges classes.
- `table.tsx` waits for `table-virtualized.tsx` (`await` at the top) only when the page has such a table.
- Rows move when they come from `items`, or with `isAnimated`. The mark in the markup is the same on the server.
- Parts outside of a `Table` have only the classes of the app.

## Tests

- `libs/ui/tests/table{,-forms,.server,-native.server}.test.tsx`, `table-tanstack*.test.ts(x)`; Chromium `libs/ui/tests-components/table{,-static,-tanstack}.test.ts`; proof of a call site `libs/compiler/tests/facts-native.test.ts`; pages: ui-docs `table-*`, 0 KB of script where the form without script is taken.
