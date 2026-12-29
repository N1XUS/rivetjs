# libs/ui/src/components/separator

> **Keep this file current:** ALWAYS update this CLAUDE.md in the same change whenever code in this directory changes (APIs, layout, commands, invariants, gotchas).

`@rivetjs/ui/separator`: a thin line between two things, with or without a text in its middle.

## Markup

| Part        | Element                                                                                                                     |
| ----------- | --------------------------------------------------------------------------------------------------------------------------- |
| line        | cdk `Separator`: `hr`, or `div[role=separator]` when it stands; `data-slot=separator`, `data-orientation`                   |
| with a text | `div[data-slot=separator-label]` without a role > `span[aria-hidden]`, `span.separator-label__content`, `span[aria-hidden]` |

## Invariants

- `orientation` is read once, because it picks the element: own prop, else `SeparatorContext`, else `horizontal`. To change it, make the separator anew.
- Whether there is a text is decided once. With a text it is no cdk part and always horizontal; the text stays readable for screen readers.
- With a text the attributes of the app go to the box around the lines.

## Tests

- `libs/ui/tests/separator{,.server}.test.tsx`.
