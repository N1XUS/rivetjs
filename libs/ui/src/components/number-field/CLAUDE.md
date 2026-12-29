# libs/ui/src/components/number-field

> **Keep this file current:** ALWAYS update this CLAUDE.md in the same change whenever code in this directory changes (APIs, layout, commands, invariants, gotchas).

`@rivetjs/ui/number-field`: a field for a number, on `@rivetjs/cdk/number-field`. Motion: `docs/design/specs/2026-12-24-numbers-design.md`.

## Markup

| Part                             | Element                                                                                                 |
| -------------------------------- | ------------------------------------------------------------------------------------------------------- |
| root                             | cdk `NumberField`, `data-slot=number-field`, `data-scrubbable`                                          |
| Group                            | cdk `Group`, `data-slot=number-field-group`                                                             |
| Input                            | cdk `Input`, `data-slot=number-field-input`                                                             |
| IncrementButton, DecrementButton | cdk `Button` with `slot=increment` / `decrement`, `data-slot=number-field-{increment,decrement}-button` |

## Invariants

- `isAnimated` and `isScrubbable` are read once and pick the `motion` of the cdk field. Without both it is `undefined`: plain steps.
- Typing never moves. Only a step rolls the digits, a held button counts on, and a step without room nudges the number.
- `children` of a button replace its icon.
- `label`, `description`, `errorMessage` and `placeholder` count only without `children`.

## Tests

- `libs/ui/tests/input-fields{,.server}.test.tsx`, types `input-fields.types.tsx`; Chromium `libs/ui/tests-components/forms.test.ts`; pages: ui-docs `number-field-*`.
