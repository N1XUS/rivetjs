# libs/ui/src/components/typography

> **Keep this file current:** ALWAYS update this CLAUDE.md in the same change whenever code in this directory changes (APIs, layout, commands, invariants, gotchas).

`@rivetjs/ui/typography`: text in the sizes of the theme. Ported from HeroUI v3.2.6 `packages/react/src/components/typography` onto `@rivetjs/cdk/text`.

## Markup

| Part                           | Element                                                                        |
| ------------------------------ | ------------------------------------------------------------------------------ |
| root, Heading, Paragraph, Code | cdk `Text` as `p`, `code` or `h1` to `h6`, `data-slot=typography`, `data-type` |
| Prose                          | `div[data-slot=prose]`                                                         |

## Invariants

- `type` (and `level`, `size`) is read once, because it picks the element. For another one the part has to be made anew, with a keyed `Show`.
- `align`, `class`, `color`, `truncate` and `weight` are live. The cdk `Text` takes the class as a plain value, so it gets a function when one of them can change (`hasLiveProp`, `renderClass`).

## Tests

- `libs/ui/tests/typography{,.server}.test.tsx`, `typography.types.tsx`, `live-props-wave1.test.tsx`; pages: ui-docs `typography-*`.
