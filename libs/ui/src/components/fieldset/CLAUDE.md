# libs/ui/src/components/fieldset

> **Keep this file current:** ALWAYS update this CLAUDE.md in the same change whenever code in this directory changes (APIs, layout, commands, invariants, gotchas).

`@rivetjs/ui/fieldset`: fields that belong together under one heading, on the `fieldset` of the browser.

## Markup

| Part    | Element                                                          |
| ------- | ---------------------------------------------------------------- |
| root    | `fieldset[data-slot=fieldset]`, `data-disabled` while `disabled` |
| Legend  | `legend[data-slot=fieldset-legend]`                              |
| Group   | `div[data-slot=fieldset-field-group]`                            |
| Actions | `div[data-slot=fieldset-actions]`                                |

## Invariants

- `disabled` goes on to the cdk parts inside through their contexts (Button, CheckboxGroup, Link, RadioGroup, Slider, ToggleButton, ToggleButtonGroup). The browser does not switch off parts drawn as `div`, and a button it switches off would not show `data-disabled`.
- A live `disabled` gives those contexts one object with a getter, so the children are made once and what a person typed stays. A fixed one costs no contexts at all unless it is `true`.
- The props of the generic parts are `XProps<E> & JSX.IntrinsicElements[E]` without `Omit`: with it TypeScript gives up (TS2590).

## Tests

- `libs/ui/tests/text-fields{,.server}.test.tsx`, types `text-fields.types.tsx`; pages: ui-docs `fieldset-*`.
