# libs/ui/src/components/resizable

> **Keep this file current:** ALWAYS update this CLAUDE.md in the same change whenever code in this directory changes (APIs, layout, commands, invariants, gotchas).

`@rivetjs/ui/resizable`: panels with handles between them, on `@rivetjs/cdk/resizable`. The API of shadcn/ui, with handle types and variants of our own (TW-166).

## Markup

| Part        | Element                                                                                                                                |
| ----------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| root, Group | cdk `Group`, `data-slot=resizable-panel-group`                                                                                         |
| Panel       | cdk `Panel`, `data-slot=resizable-panel` on the outer element, `class` on the inner one                                                |
| Handle      | cdk `Separator` (`role=separator`), `data-slot=resizable-handle`, `data-type` > `div[data-slot=resizable-handle-grip]` or an Indicator |
| Indicator   | `div[aria-hidden][data-slot=resizable-indicator][data-type]`                                                                           |

## Invariants

- The cdk has all of the behaviour. Our parts add a class and a `data-slot` and hand on every other prop.
- All props are read once, as the cdk parts do, `class` too.
- `withHandle` (shadcn) is the same as `type="drag"`; an explicit `type` wins.
- Children of a handle replace its mark.
- The dots stand upright between panels side by side and lie between stacked ones: two icons, not one that is turned.

## Tests

- `libs/ui/tests/resizable.server.test.tsx`, behaviour `libs/cdk/tests/resizable*`; pages: ui-docs `resizable-*`.
