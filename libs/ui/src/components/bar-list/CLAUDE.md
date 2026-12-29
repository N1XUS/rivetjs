# libs/ui/src/components/bar-list

> **Keep this file current:** ALWAYS update this CLAUDE.md in the same change whenever code in this directory changes (APIs, layout, commands, invariants, gotchas).

`@rivetjs/ui/bar-list`: a ranked list with a bar behind each row. Spec: `docs/design/specs/2026-12-23-voice-components-design.md`.

## Files

| File           | What                                                   |
| -------------- | ------------------------------------------------------ |
| `bar-list.tsx` | the list and its rows. Start here                      |
| `move-rows.ts` | rows travel to their new place, on `@rivetjs/cdk/flip` |

## Markup

| Part     | Element                                                                                                                                 |
| -------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| root     | `ol[role=list][data-slot=bar-list]`, `data-count` with `items`                                                                          |
| Item     | `li[data-slot=bar-list-item]` > `a`, `button`, `div` or the element of `render`, `data-slot=bar-list-row`                               |
| in a row | `span[aria-hidden][data-slot=bar-list-bar]` with `--bar-list-share`, `span[data-slot=bar-list-label]`, `span[data-slot=bar-list-value]` |

## Invariants

- The server prints the final order, the length of the bars and the values.
- `order` is the order on screen. It follows the items in an effect, so that `move-rows.ts` can measure the old places first.
- Rows are kept by key (`id`, else the label), not by item. A row that is gone from `items` stays readable until `order` drops it.
- `data-count` reads the live items: that read wakes the list on a page from the server.
- The element of a row is chosen by conditions in the markup, one in the other. In a function they would make the element again whenever `href` changes.

## Tests

- `libs/ui/tests/bar-list{,.server}.test.tsx`; pages: ui-docs `bar-list-*`.
