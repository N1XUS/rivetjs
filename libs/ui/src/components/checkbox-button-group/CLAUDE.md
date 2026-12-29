# libs/ui/src/components/checkbox-button-group

> **Keep this file current:** ALWAYS update this CLAUDE.md in the same change whenever code in this directory changes (APIs, layout, commands, invariants, gotchas).

`@rivetjs/ui/checkbox-button-group`: a checkbox group drawn as cards, on `@rivetjs/cdk/checkbox-group`. Independent implementation, the set of features was taken from the public docs of commercial UI kits.

## Markup

| Part        | Element                                                                                                                                                                                              |
| ----------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| root        | cdk `CheckboxGroup` (`role=group`), `data-slot=checkbox-button-group`                                                                                                                                |
| Item        | cdk `CheckboxField` (`div`, `data-slot=checkbox-button-group-field`, `fieldClass`) > cdk `CheckboxButton` (`label` with the hidden native checkbox, `data-slot=checkbox-button-group-item`, `class`) |
| Indicator   | `span[aria-hidden][data-slot=checkbox-button-group-indicator]` (`data-custom` with a mark of the app) > `../checkbox/check-mark.tsx`                                                                 |
| ItemIcon    | `span[aria-hidden][data-slot=checkbox-button-group-item-icon]`                                                                                                                                       |
| ItemContent | `span[data-slot=checkbox-button-group-item-content]`                                                                                                                                                 |

## Invariants

- A `Label` inside a card is drawn as `span` (`LabelContext`): the card is a `label` already.
- `label`, `description`, `errorMessage` and `items` count only without `children`, else a warning in development. `items` are live, told apart by `value`.
- The context has plain data, never the functions for the classes: they cannot be sent with a page from the server.

## Tests

- `libs/ui/tests/checkbox-button-group{,.server}.test.tsx`, types `checkbox-button-group.types.tsx`; pages: ui-docs `checkbox-button-group-*`.
