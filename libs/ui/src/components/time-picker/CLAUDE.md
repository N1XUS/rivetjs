# libs/ui/src/components/time-picker

> **Keep this file current:** ALWAYS update this CLAUDE.md in the same change whenever code in this directory changes (APIs, layout, commands, invariants, gotchas).

`@rivetjs/ui/time-picker`: a time to type or to turn on wheels, from `../time-field`, `@rivetjs/cdk/dialog` and the cdk `TimeWheels`.

## Markup

| Part             | Element                                                      |
| ---------------- | ------------------------------------------------------------ |
| root             | ui `TimeField` in a cdk `DialogTrigger`                      |
| Trigger          | cdk `Button`, `data-slot=time-picker-trigger`                |
| TriggerIndicator | `span[aria-hidden][data-slot=time-picker-trigger-indicator]` |
| Popover          | cdk `Popover`, `data-slot=time-picker-popover`               |
| Wheels           | cdk `TimeWheels`                                             |

## Invariants

- The panel opens at the whole field (`fieldRect`, `[data-slot=date-input-group]`), not at the button.
- The children of the Popover are a function: the wheels are made only when the panel opens.
- The wheels keep their classes outside of a picker too, unlike the other parts.
- The context has plain data, never the functions for the classes: they cannot be sent with a page from the server.
- The class of a cdk part is a function only when a prop it depends on is live; otherwise it stays a plain text.

## Tests

- `libs/ui/tests/time-picker{,.server}.test.tsx`, types `time-picker.types.tsx`; pages: ui-docs `time-picker-*`.
