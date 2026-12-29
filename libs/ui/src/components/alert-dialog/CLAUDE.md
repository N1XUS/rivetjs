# libs/ui/src/components/alert-dialog

> **Keep this file current:** ALWAYS update this CLAUDE.md in the same change whenever code in this directory changes (APIs, layout, commands, invariants, gotchas).

`@rivetjs/ui/alert-dialog`: a question over the page that has to be answered. Ported from HeroUI v3.2.6 `packages/react/src/components/alert-dialog` onto `@rivetjs/cdk/dialog` and `@rivetjs/cdk/modal`; `isAnimated` is ours.

## Files

| File         | What                                                                         |
| ------------ | ---------------------------------------------------------------------------- |
| `root.tsx`   | open or closed; Trigger                                                      |
| `layers.tsx` | Backdrop, Container, Dialog                                                  |
| `parts.tsx`  | what stands in the dialog: Header, Icon, Heading, Body, Footer, CloseTrigger |
| `context.ts` | what root and container share, classes per look                              |
| `index.ts`   | exports only                                                                 |

## Markup

| Part                       | Element                                                                           |
| -------------------------- | --------------------------------------------------------------------------------- |
| root                       | cdk `DialogTrigger`, no element                                                   |
| Trigger                    | cdk `Pressable` around `div[role=button][data-slot=alert-dialog-trigger]`         |
| Backdrop                   | cdk `ModalOverlay`, `data-slot=alert-dialog-backdrop`, in the overlay layer       |
| Container                  | cdk `Modal`, `data-slot=alert-dialog-container`, `data-placement`                 |
| Dialog                     | cdk `Dialog[role=alertdialog]`, `data-slot=alert-dialog-dialog`, `data-placement` |
| Header, Body, Footer, Icon | `div`, `data-slot=alert-dialog-<part>`                                            |
| Heading                    | cdk `Heading slot=title`, names the dialog                                        |
| CloseTrigger               | ui `CloseButton slot=close`, `data-slot=alert-dialog-close-trigger`               |

## Invariants

- A press outside and Escape do not close it, unless the app asks for it (`isDismissable`, `isKeyboardDismissDisabled={false}`).
- Backdrop: a click goes to the handler of the app and stops there. `motion` stands after the rest attributes.
- Container and Dialog share `size` and `placement` once, when they are made. The class of the container itself stays live.
- Parts outside of an `AlertDialog` have only the classes of the app. A Backdrop with `isOpen` needs no root.
- `// @rivet-class-resolvers slotsOf` in `parts.tsx`, and `closeTriggerClass` beside it, tell the build that no class of an app goes into the class of the close button: without them tailwind-merge would load.

## Tests

- `libs/ui/tests/alert-dialog{,.server}.test.tsx`, types `alert-dialog.types.tsx`; Chromium `libs/ui/tests-components/alert-dialog.test.ts`; pages: ui-docs `alert-dialog-*`.
