# libs/ui/src/components/date-range-picker

> **Keep this file current:** ALWAYS update this CLAUDE.md in the same change whenever code in this directory changes (APIs, layout, commands, invariants, gotchas).

`@rivetjs/ui/date-range-picker`: a first and a last date to type or to pick from a calendar, on `@rivetjs/cdk/date-picker`. The calendar is `RangeCalendar`.

## Markup

| Part             | Element                                                            |
| ---------------- | ------------------------------------------------------------------ |
| root             | cdk `DateRangePicker`, `data-slot=date-range-picker`               |
| Trigger          | cdk `Button`, `data-slot=date-range-picker-trigger`                |
| TriggerIndicator | `span[aria-hidden][data-slot=date-range-picker-trigger-indicator]` |
| RangeSeparator   | `span[aria-hidden][data-slot=date-range-picker-range-separator]`   |
| Popover          | cdk `Popover`, `data-slot=date-range-picker-popover`               |

## Invariants

- `value`, `defaultValue`, `minValue`, `maxValue`, `placeholderValue` go on to the cdk as text (`dateProps` in `../../utils/date-value.ts`): date objects cannot be sent with a page from the server. A value the app keeps itself is a signal of both dates as text.
- The focus after a close and the keys work as in `../date-picker/CLAUDE.md`, with the same code (`useReturnFocus`). The root always passes on an `id`.
- The context has plain data, never the functions for the classes: they cannot be sent with a page from the server.
- The class of a cdk part is a function only when a prop it depends on is live; otherwise it stays a plain text.

## Tests

- `libs/ui/tests/date-picker{,.server}.test.tsx`, types `date-picker.types.tsx`; pages: ui-docs `date-range-picker-*`.
