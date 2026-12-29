# libs/ui/src/components/stepper

> **Keep this file current:** ALWAYS update this CLAUDE.md in the same change whenever code in this directory changes (APIs, layout, commands, invariants, gotchas).

`@rivetjs/ui/stepper`: a list of steps that shows how far one has come, on `@rivetjs/cdk/stepper` (its `list` form).

## Markup

| Part                        | Element                                                                                            |
| --------------------------- | -------------------------------------------------------------------------------------------------- |
| root                        | `ol[data-slot=stepper]`                                                                            |
| Step                        | `li[data-slot=stepper-step]` with `data-status`, `aria-current=step`; in it a `button`, or a `div` |
| Indicator                   | `span[aria-hidden][data-slot=stepper-indicator]`                                                   |
| Icon                        | `span[data-slot=stepper-icon]`, a dot while it is empty                                            |
| Content, Title, Description | `span[data-slot=stepper-…]`                                                                        |
| Separator                   | `span[aria-hidden]` with a track and a fill, `--stepper-separator-progress`                        |

## Invariants

- The steps are buttons with `onStepChange`, or when `currentStep` is a Signal. Else they only show.
- Steps before the current one are complete.
- The check of a complete step stands in a `Show`: a ternary would draw it again whenever the current step changes.
- `useStepperStep` takes the stepper from the step around, not from the stepper around: the server renders the children of a provider later.
- `orientation` and `size` are read once. They change only the class of the root.
- The line after the last step is hidden by the stylesheet, unless `force`.
- `title` and `description` count only without `children`.

## Tests

- `libs/ui/tests/stepper{,.server}.test.tsx`, types `stepper.types.tsx`; Chromium `libs/ui/tests-components/stepper.test.ts`; pages: ui-docs `stepper-*`.
