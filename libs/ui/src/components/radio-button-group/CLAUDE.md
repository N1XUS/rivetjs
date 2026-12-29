# libs/ui/src/components/radio-button-group

> **Keep this file current:** ALWAYS update this CLAUDE.md in the same change whenever code in this directory changes (APIs, layout, commands, invariants, gotchas).

`@rivetjs/ui/radio-button-group`: a radio group drawn as cards, on `@rivetjs/cdk/radio-group`. Independent implementation, the set of features was taken from the public docs of commercial UI kits.

## Markup

| Part        | Element                                                                                                                                                                               |
| ----------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| root        | cdk `RadioGroup` (`role=radiogroup`), `data-slot=radio-button-group`                                                                                                                  |
| Item        | cdk `RadioField` (`div`, `data-slot=radio-button-group-field`, `fieldClass`) > cdk `RadioButton` (`label` with the hidden native radio, `data-slot=radio-button-group-item`, `class`) |
| Indicator   | `span[aria-hidden][data-slot=radio-button-group-indicator]` (`data-custom` with a mark of the app) > `span[data-radio-dot]`                                                           |
| ItemIcon    | `span[aria-hidden][data-slot=radio-button-group-item-icon]`                                                                                                                           |
| ItemContent | `span[data-slot=radio-button-group-item-content]`                                                                                                                                     |

## Invariants

- A `Label` inside a card is drawn as `span` (`LabelContext`): the card is a `label` already.
- `label`, `description`, `errorMessage` and `items` count only without `children`, else a warning in development. `items` are live, told apart by `value`.
- The context has plain data, never the functions for the classes: they cannot be sent with a page from the server.
- `radioMotion` (`../radio-group/radio-motion.ts`) takes `ref` and `onChange` of the root: the ring of the chosen card glides to the next one. `data-radio-card` and `data-radio-dot` are its marks.

## Tests

- `libs/ui/tests/radio-button-group{,.server}.test.tsx`, types `radio-button-group.types.tsx`; pages: ui-docs `radio-button-group-*`.
