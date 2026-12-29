# libs/ui/src/components/data-grid

> **Keep this file current:** ALWAYS update this CLAUDE.md in the same change whenever code in this directory changes (APIs, layout, commands, invariants, gotchas).

`@rivetjs/ui/data-grid`: rows and columns from data, with the look of `Table`. Rivet-authored. Behaviour is `@rivetjs/cdk/data-grid`: this folder adds classes, icons and motion.

## Markup

| Part | Element                                                                                       |
| ---- | --------------------------------------------------------------------------------------------- |
| root | cdk `DataGrid[data-slot=data-grid]`, `data-list-motion`; classes `table__*` with `data-grid*` |

The parts inside are listed on the ui-docs page `data-grid`.

## Invariants

- Every prop of the cdk goes through. The classes of the app stand behind ours, and each `render*` prop replaces one of our icons.
- The classes are plain strings before the JSX: a prop that reads the slot functions would become live, and functions do not reach a resumed page.
- `variant` and the class props are read once, as in the cdk. `data`, `columns`, `filter`, `page`, `pageSize`, `isLoadingMore` and `disabledKeys` stay live.
- Columns with `cell` or `header` functions have to be made inside the component, so that the compiler registers the functions. Columns of plain data can stand in the module.
- Rows move to their new places after a sort, an unfold or a delete (`isAnimated`, `@rivetjs/cdk/list-motion`, loaded with the code of the grid). All other motion is CSS and stops with reduced motion.

## Tests

- `libs/ui/tests/data-grid{,.server}.test.tsx`, `data-grid.types.tsx`; Chromium `libs/ui/tests-components/data-grid.test.ts`; pages: ui-docs `data-grid-*`.
