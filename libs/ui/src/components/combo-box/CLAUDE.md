# libs/ui/src/components/combo-box

> **Keep this file current:** ALWAYS update this CLAUDE.md in the same change whenever code in this directory changes (APIs, layout, commands, invariants, gotchas).

`@rivetjs/ui/combo-box`: a field to type into that narrows down a list, on `@rivetjs/cdk/combobox`.

## Markup

| Part       | Element                                                              |
| ---------- | -------------------------------------------------------------------- |
| root       | cdk `ComboBox`, `data-slot=combo-box`                                |
| InputGroup | cdk `Group`, `data-slot=combo-box-input-group` > ui `Input`, Trigger |
| Value      | cdk `ComboBoxValue`, `data-slot=combo-box-value`                     |
| Trigger    | cdk `Button`, `data-slot=combo-box-trigger`, `data-open`             |
| Popover    | cdk `Popover`, `data-slot=combo-box-popover`, in the overlay layer   |
| Item       | `ListBox.Item` with its `ItemIndicator`                              |

## Invariants

- `ComboBoxContext` has a module of its own: ui `Input` reads the variant from it and must not load the cdk ComboBox.
- The context has plain data, never the functions for the classes: they cannot be sent with a page from the server.
- `label`, `placeholder`, `description`, `errorMessage` or `items` makes the short form: Label, InputGroup, Popover with ListBox, Description, FieldError. Decided once. With parts as children `items` goes to the `ListBox` in them.
- `menuTrigger` is `focus` here, not the default of the cdk.
- The Popover reads `isAnimated` once.

## Tests

- `libs/ui/tests/combo-box{,.server}.test.tsx`, `combo-box-dev.test.ts`, types `combo-box.types.tsx`; pages: ui-docs `combo-box-*`.
