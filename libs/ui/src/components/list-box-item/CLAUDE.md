# libs/ui/src/components/list-box-item

> **Keep this file current:** ALWAYS update this CLAUDE.md in the same change whenever code in this directory changes (APIs, layout, commands, invariants, gotchas).

`@rivetjs/ui/list-box-item`: one option of a list, on `@rivetjs/cdk/list-box`. Ported from HeroUI v3.2.6 `packages/react/src/components/list-box-item`. ListBox and all fields with a list draw with it.

## Markup

| Part      | Element                                                                                            |
| --------- | -------------------------------------------------------------------------------------------------- |
| root      | cdk `ListBoxItem`, `data-slot=list-box-item`                                                       |
| Indicator | `span[aria-hidden][data-slot=list-box-item-indicator]`, `data-visible` while chosen; in it a check |

## Invariants

- The context has plain data (`variant`, `state`), never the functions for the classes: they cannot be sent with a page from the server.
- A mark outside of an option has only the classes of the app.
- The check is one line that is drawn by `stroke-dashoffset`: 72 hidden, 48 drawn, over a dash of 24. The path of lucide is 22.6 long.
- `ListBoxItemWithIndicator` is the `Item` of Select, ComboBox, Autocomplete, CellSelect and InlineSelect, not a part of `ListBox`: plain options have no mark.
- It decides once whether its children are text. Text stays live and gives `textValue`, anything else is drawn as it came: asked again it would be made twice.

## Tests

- `libs/ui/tests/list-box{,.server}.test.tsx`, `item-children-live.test.tsx`, `picker-item-live.test.tsx`, types `collections-list.types.tsx`; pages: ui-docs `list-box-item-*`, `list-box-*`, `select-*`.
