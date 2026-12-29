# libs/ui/src/components/select

> **Keep this file current:** ALWAYS update this CLAUDE.md in the same change whenever code in this directory changes (APIs, layout, commands, invariants, gotchas).

`@rivetjs/ui/select`: a field that opens a list and shows what was chosen, on `@rivetjs/cdk/select/parts`.

## Files

| File          | What                                                              |
| ------------- | ----------------------------------------------------------------- |
| `root.tsx`    | the field: what is chosen, the short form with `label` or `items` |
| `trigger.tsx` | what stands in the field: Trigger, Value, Indicator, ClearButton  |
| `popover.tsx` | the panel with the list, and Item                                 |
| `context.ts`  | what the root shares, classes per look                            |
| `index.ts`    | exports only                                                      |

## Markup

| Part        | Element                                                                                                  |
| ----------- | -------------------------------------------------------------------------------------------------------- |
| root        | cdk `Select`, `data-slot=select`                                                                         |
| Trigger     | cdk `Button`, `data-slot=select-trigger`                                                                 |
| Value       | cdk `SelectValue`, `data-slot=select-value`                                                              |
| Indicator   | `span[data-open]`, `data-slot=select-default-indicator`, or `select-indicator` around an icon of the app |
| ClearButton | `span[aria-hidden][data-slot=select-clear-button]` (`data-empty`), as a button cannot stand in a button  |
| Popover     | cdk `Popover`, `data-slot=select-popover`, in the overlay layer                                          |
| Item        | `ListBox.Item` with its `ItemIndicator`                                                                  |

## Invariants

- Import from `@rivetjs/cdk/select/parts`, never from `@rivetjs/cdk/select`: that one brings its own popover and field into the page.
- The context has plain data, never the functions for the classes: they cannot be sent with a page from the server.
- The Trigger looks for a clear button in the DOM when a key is pressed, and the clear button reads `disabled` of its trigger when it is clicked: a page from the server runs no mount code that could register them.
- `label` or `items` makes the short form: Label, Trigger, Popover and ListBox around the children. Decided once. Parts as children win over `items`, with a warning in development.
- Popover and Value read `isAnimated` once.

## Tests

- `libs/ui/tests/select{,.server}.test.tsx`, `select-grid{,.server}.test.tsx`, types `select.types.tsx`; pages: ui-docs `select-*`.
