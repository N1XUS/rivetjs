# libs/ui/src/components/toggle-button-group

> **Keep this file current:** ALWAYS update this CLAUDE.md in the same change whenever code in this directory changes (APIs, layout, commands, invariants, gotchas).

`@rivetjs/ui/toggle-button-group`: buttons in a row that stay pressed, on `@rivetjs/cdk/toggle-button-group`.

## Markup

| Part      | Element                                                                                           |
| --------- | ------------------------------------------------------------------------------------------------- |
| root      | cdk `ToggleButtonGroup`, `data-slot=toggle-button-group`, `data-toggle-motion` while `isAnimated` |
| Separator | `span[aria-hidden][data-slot=toggle-button-group-separator]`                                      |

## Invariants

- `toggle-button-group-context.ts` is a module of its own: `ToggleButton` reads it and must not load the cdk group.
- The context has plain data, never the functions for the classes: they cannot be sent with a page from the server. `orientation` is always set inside a group: without it a part knows that it stands outside.
- The marks that move are `@rivetjs/cdk/selection-mark`, loaded by `toggle-button-group-motion.ts` as in `../segment/segment-motion.ts`. With `[data-toggle-motion]` in a page from the server it is loaded together with the component, so the first press already moves; a group made in the browser asks for it when it is made.
- At rest the buttons paint themselves: no element more, and the server prints the same with and without motion.
- `classOf` is a constant of the body, not inline in the JSX: the build can send only such a function with a page from the server.

## Tests

- `libs/ui/tests/toggle-button-group.test.tsx`; pages: ui-docs `toggle-button-group-*`.
