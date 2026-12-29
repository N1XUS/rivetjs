# libs/ui/src/components/radio

> **Keep this file current:** ALWAYS update this CLAUDE.md in the same change whenever code in this directory changes (APIs, layout, commands, invariants, gotchas).

`@rivetjs/ui/radio`: one choice of a `RadioGroup`, on `@rivetjs/cdk/radio-group`.

## Markup

| Part      | Element                                                                                   |
| --------- | ----------------------------------------------------------------------------------------- |
| root      | cdk `RadioField`, `data-slot=radio`                                                       |
| Content   | cdk `RadioButton`, a `label` around the hidden `input`, `data-slot=radio-content`         |
| Control   | `span[data-slot=radio-control]`                                                           |
| Indicator | `span[aria-hidden][data-slot=radio-indicator]`, `data-radio-dot` while it has no children |

## Invariants

- A `Label` inside of Content is drawn as a `span`: Content is the `label` already.
- `Description` and `FieldError` stand beside Content, not in it: else a press on them would choose the radio.
- The dot that moves from one radio to the next belongs to the group (`../radio-group/radio-motion.ts`). It finds the marks by `data-radio-dot`.
- `label` and `description` count only without `children`.

## Tests

- `libs/ui/tests/toggles{,.server}.test.tsx`, types `toggles.types.tsx`; Chromium `libs/ui/tests-components/toggles.test.ts`; pages: ui-docs `radio-group-*`.
