# libs/ui/src/components/date-input-group

> **Keep this file current:** ALWAYS update this CLAUDE.md in the same change whenever code in this directory changes (APIs, layout, commands, invariants, gotchas).

`@rivetjs/ui/date-input-group`: the box of a date or time field, on `@rivetjs/cdk/group` and `@rivetjs/cdk/date-field`. `DateField`, `TimeField` and the pickers take their parts from here.

## Markup

| Part           | Element                                                                            |
| -------------- | ---------------------------------------------------------------------------------- |
| root           | cdk `Group`, `data-slot=date-input-group`                                          |
| Prefix, Suffix | `div[data-slot=date-input-group-prefix]`, `div[data-slot=date-input-group-suffix]` |
| InputContainer | `div[data-slot=date-input-group-input-container]`, scrolls sideways                |
| Input          | cdk `DateInput`, `data-slot=date-input-group-input`                                |
| Segment        | cdk `DateSegment`, `data-slot=date-input-group-segment`                            |

## Invariants

- One Input for dates and times: the cdk `DateInput` takes the state of the DateField or the TimeField around it.
- The context has plain data, never the functions for the classes: they cannot be sent with a page from the server.
- The class of a cdk part is a function only when a prop it depends on is live; otherwise it stays a plain text.

## Tests

- `libs/ui/tests/date-field{,.server}.test.tsx`, `time-field.test.tsx`; pages: ui-docs `date-field-*`, `time-field-*`.
