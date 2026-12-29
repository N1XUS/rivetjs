# libs/ui/src/components/select-grid

> **Keep this file current:** ALWAYS update this CLAUDE.md in the same change whenever code in this directory changes (APIs, layout, commands, invariants, gotchas).

`@rivetjs/ui/select-grid`: pictures that are selected by sweeping over them and resized by pinching. Rivet-authored. Behaviour: `@rivetjs/cdk/select-grid`.

## Files

| File         | What                                                                     |
| ------------ | ------------------------------------------------------------------------ |
| `root.tsx`   | the grid: selection, number of columns, the code behind fingers and keys |
| `item.tsx`   | Item, Media, Check, and Heading between the items                        |
| `context.ts` | what grid and item share, `useSelectGrid`                                |
| `slots.ts`   | classes of all parts                                                     |
| `index.ts`   | exports only                                                             |

## Markup

| Part    | Element                                                                                          |
| ------- | ------------------------------------------------------------------------------------------------ |
| root    | `div[role=group][data-select-grid]`, `data-slot=select-grid`, `--select-grid-columns` in `style` |
| Item    | `button[aria-pressed][data-select-item][data-key]`, `data-slot=select-grid-item`                 |
| Media   | `span[data-slot=select-grid-media]`                                                              |
| Check   | `span[data-slot=select-grid-check]`                                                              |
| Heading | `div[role=heading][aria-level][data-select-heading]`, `data-slot=select-grid-heading`            |

## Invariants

- `attachSelectGrid` is made at the first press, focus or key, and the event goes on to it: on a page from the server the first sweep counts.
- `setColumns` calls `attach()` before it writes the number: the behaviour has to see where the pictures are now.
- The options are getters that read without tracking: a later change counts, and nothing is made again.
- The selection is a `Set` in the order of selecting; `position()` reads its place from there.
- A function as `children` of an item draws all of it, other children stand in Media with a Check beside.

## Tests

- `libs/ui/tests/select-grid{,.server}.test.tsx`; behaviour in Chromium `libs/cdk/tests/select-grid.browser.test.tsx`; pages: ui-docs `select-grid-*`.
