# libs/ui/src/components/menu-item

> **Keep this file current:** ALWAYS update this CLAUDE.md in the same change whenever code in this directory changes (APIs, layout, commands, invariants, gotchas).

`@rivetjs/ui/menu-item`: one entry of a menu, on `@rivetjs/cdk/menu`. Ported from HeroUI v3.2.6 `packages/react/src/components/menu-item`. Dropdown, Menu and the palette of Command draw with it.

## Markup

| Part             | Element                                                                                                              |
| ---------------- | -------------------------------------------------------------------------------------------------------------------- |
| root             | cdk `MenuItem`, `data-slot=menu-item`                                                                                |
| Indicator        | `span[aria-hidden][data-slot=menu-item-indicator]`, `data-type`, `data-visible` while chosen; in it a check or a dot |
| SubmenuIndicator | `span[aria-hidden][data-slot=submenu-indicator]`, only in an entry with a menu of its own                            |

## Invariants

- The context has plain data (`variant`, `state`), never the functions for the classes: they cannot be sent with a page from the server.
- Marks outside of an entry have only the classes of the app.
- The check is one line that is drawn by `stroke-dashoffset`: 72 hidden, 48 drawn, over a dash of 24. The path of lucide is 22.6 long.

## Tests

- `libs/ui/tests/dropdown{,.server}.test.tsx`, `context-menu-command{,.server}.test.tsx`, types `collections-menu.types.tsx`; pages: ui-docs `menu-item-*`, `dropdown-*`.
