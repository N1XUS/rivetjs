# libs/ui/src/components/date-picker

> **Keep this file current:** ALWAYS update this CLAUDE.md in the same change whenever code in this directory changes (APIs, layout, commands, invariants, gotchas).

`@rivetjs/ui/date-picker`: a date to type or to pick from a calendar, on `@rivetjs/cdk/date-picker`. The field is `DateField.Group` and its parts, the calendar `Calendar`.

## Markup

| Part             | Element                                                                        |
| ---------------- | ------------------------------------------------------------------------------ |
| root             | cdk `DatePicker`, `data-slot=date-picker`                                      |
| Trigger          | cdk `Button`, `data-slot=date-picker-trigger`, as a rule in `DateField.Suffix` |
| TriggerIndicator | `span[aria-hidden][data-slot=date-picker-trigger-indicator]`                   |
| Popover          | cdk `Popover`, `data-slot=date-picker-popover`                                 |

## Invariants

- `value`, `defaultValue`, `minValue`, `maxValue`, `placeholderValue` go on to the cdk as text (`dateProps` in `../../utils/date-value.ts`): date objects cannot be sent with a page from the server. A value the app keeps itself is a signal of that text.
- After a close that followed a key the focus goes back to the button. It is found by its id, `<id of the picker>-button`, so the root always passes on an `id`.
- `restore` is one flag for the whole page, as one picker is open at a time. `date-range-picker` takes it from here.
- Keys count only while the picker is open (`useReturnFocus` in `return-focus.tsx`, shared with the range picker). The listener is a `clientEvent`: it ends with the picker, also with one that goes away open.
- The context has plain data, never the functions for the classes: they cannot be sent with a page from the server.
- The class of a cdk part is a function only when a prop it depends on is live; otherwise it stays a plain text.

## Tests

- `libs/ui/tests/date-picker{,.server}.test.tsx`, types `date-picker.types.tsx`; Chromium `libs/ui/tests-components/date-picker-scroll.test.ts`; pages: ui-docs `date-picker-*`.
