# libs/ui/src/components/animated-number

> **Keep this file current:** ALWAYS update this CLAUDE.md in the same change whenever code in this directory changes (APIs, layout, commands, invariants, gotchas).

`@rivetjs/ui/animated-number`: a formatted number whose digits roll to the next value. Format = `formatNumberValue` of `../number-value`, motion = `rollNumber` of `@rivetjs/cdk/text-transition`.

## Markup

| Part           | Element                                                                              |
| -------------- | ------------------------------------------------------------------------------------ |
| root           | `span.animated-number[data-slot=animated-number]`, `data-negative="true"` below zero |
| prefix, suffix | `span[data-slot=animated-number-prefix]`, `-suffix`, only when given                 |
| value          | `span[data-slot=animated-number-value]`, the text `rollNumber` moves                 |

## Invariants

- `rollNumber` owns the text node after the first render, so the node is bound to `first` only. Bind the live number there and both write it.
- `first` is a signal, so it is in the record of the server: a resumed page rolls from what the server printed.
- `data-negative` reads the live number. That read wakes this part of a resumed page when the value changes; nothing runs before.

## Tests

- `libs/ui/tests/animated-number{,.server}.test.tsx`; pages: ui-docs `animated-number-*`.
