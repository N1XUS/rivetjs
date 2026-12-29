# libs/ui/src/components/accordion

> **Keep this file current:** ALWAYS update this CLAUDE.md in the same change whenever code in this directory changes (APIs, layout, commands, invariants, gotchas).

`@rivetjs/ui/accordion`: questions that open and close. Ported from HeroUI v3.2.6 `packages/react/src/components/accordion` onto `@rivetjs/cdk/disclosure`, with a second form of plain `<details>` that ships no script.

## Files

| File            | What                                                                                                    |
| --------------- | ------------------------------------------------------------------------------------------------------- |
| `accordion.tsx` | all parts and the `@rivet-native` line: the scripted form on the cdk, and the choice between both forms |
| `native.tsx`    | the parts without script, and which root may take them (`nativeAccordionOf`)                            |
| `context.ts`    | what root and items share, classes per variant, the surface for things inside                           |
| `props.ts`      | props of all parts                                                                                      |
| `index.ts`      | exports only                                                                                            |

## Markup

| Part      | Scripted                                                            | Without script                                                     |
| --------- | ------------------------------------------------------------------- | ------------------------------------------------------------------ |
| root      | cdk `DisclosureGroup`, `data-slot=accordion`                        | `div` with `data-native`                                           |
| item      | cdk `Disclosure`, `data-slot=accordion-item`, `data-hide-separator` | `details`, with a common `name` unless several may be open         |
| heading   | cdk `Heading`, `data-slot=accordion-heading`                        | the same `h1` to `h6` inside `summary.accordion__summary[data-nc]` |
| trigger   | cdk `Button slot=trigger`, `data-slot=accordion-trigger`            | `span`                                                             |
| indicator | lucide chevron, or a `span` around own content; `data-expanded`     | the same, turned by `[open]`                                       |
| panel     | cdk `DisclosurePanel`, `data-slot=accordion-panel`, `data-expanded` | `div role=group` named by the trigger                              |
| body      | `data-slot=accordion-body` > inner `div` that takes the `class`     | the same                                                           |

## Invariants

- The parts named in the `// @rivet-native` line have to stay in the file of that line: the build looks nowhere else (`libs/compiler/facts-native.ts`). The build proves a call site and passes `$native: 1`, the root then checks its own props.
- An item without script always starts closed. An `open` attribute would be written again by a component around it that starts later, over what people have opened since.
- The scripted root makes the group inside both providers (`content()`): JSX makes its elements at once.
- `SurfaceContext` is always provided: `default` for `variant="surface"`, else the surface around the accordion.
- Parts outside of an `Accordion` have only the classes of the app.

## Tests

- `libs/ui/tests/accordion{,.server}.test.tsx`; Chromium `libs/ui/tests-components/accordion.test.ts`; proof of a call site `libs/compiler/tests/facts-native.test.ts`; pages: ui-docs `accordion-*`, 0 KB of script where the form without script is taken.
