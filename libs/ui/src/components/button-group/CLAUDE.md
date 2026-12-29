# libs/ui/src/components/button-group

> **Keep this file current:** ALWAYS update this CLAUDE.md in the same change whenever code in this directory changes (APIs, layout, commands, invariants, gotchas).

`@rivetjs/ui/button-group`: buttons that belong together, joined into one bar, on `@rivetjs/cdk/group`.

## Markup

| Part      | Element                                                                         |
| --------- | ------------------------------------------------------------------------------- |
| root      | cdk `Group` (`role=group`), `data-slot=button-group`                            |
| Separator | `span[aria-hidden][data-slot=button-group-separator]`, first inside of a Button |

## Invariants

- `button-group-context.ts` is a module of its own: `Button` reads it and must not load the cdk group.
- Every `Button` under the group reads the context, also one that stands deeper inside. `{ [BUTTON_GROUP_CHILD]: false }` keeps one out.
- The context has plain data, never the functions for the classes: they cannot be sent with a page from the server. `orientation` is always set inside a group: without it a part knows that it stands outside.
- `classOf` and the function for a live `isDisabled` are constants of the body, not inline and not `accessorIfLive`: the build can send only such functions with a page from the server.
- `isDisabled` may be given a function (`isDisabled={nav.isDisabled}`): it is called here, the cdk would take the function itself for `true`.

## Tests

- `libs/ui/tests/button-group.test.tsx`; Chromium `libs/ui/tests-components/button-group.test.ts`; pages: ui-docs `button-group-*`.
