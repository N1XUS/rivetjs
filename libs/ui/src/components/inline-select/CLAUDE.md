# libs/ui/src/components/inline-select

> **Keep this file current:** ALWAYS update this CLAUDE.md in the same change whenever code in this directory changes (APIs, layout, commands, invariants, gotchas).

`@rivetjs/ui/inline-select`: a select inside of a text, on `@rivetjs/cdk/select/parts`. Independent implementation, the set of features was taken from the public docs of commercial UI kits.

## Markup

| Part      | Element                                                                                                                               |
| --------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| root      | cdk `Select` drawn as a `span`, `data-slot=inline-select`                                                                             |
| Trigger   | cdk `Button`, `data-slot=inline-select-trigger`                                                                                       |
| Value     | cdk `SelectValue`, `data-slot=inline-select-value`                                                                                    |
| Indicator | `svg[data-slot=inline-select-default-indicator]`, or `span[data-slot=inline-select-indicator]` around an icon of the app; `data-open` |
| Popover   | cdk `Popover`, `data-slot=inline-select-popover`                                                                                      |
| Item      | ui `ListBox.Item` with its `ItemIndicator`                                                                                            |

## Invariants

- The root is a `span`: a `div` would close the `<p>` around it.
- `items` next to parts as `children`: the parts win, with a warning in development. Decided once.
- In `Breadcrumbs.Item` use a function child and draw the select and `separator()` there: else the link of the item goes around the button of the select.
- The context has plain data, never the functions for the classes: they cannot be sent with a page from the server.
- The class of a cdk part is a function only when a prop it depends on is live; otherwise it stays a plain text.

## Tests

- `libs/ui/tests/inline-select{,.server}.test.tsx`, types `inline-select.types.tsx`; pages: ui-docs `inline-select-*`.
