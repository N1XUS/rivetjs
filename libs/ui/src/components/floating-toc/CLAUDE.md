# libs/ui/src/components/floating-toc

> **Keep this file current:** ALWAYS update this CLAUDE.md in the same change whenever code in this directory changes (APIs, layout, commands, invariants, gotchas).

`@rivetjs/ui/floating-toc`: the sections of a long page as short bars at its side, which open into a list of their names. Rivet-authored.

## Markup

| Part    | Element                                                                                                   |
| ------- | --------------------------------------------------------------------------------------------------------- |
| root    | cdk `DialogTrigger`, no element                                                                           |
| Trigger | cdk `Button[data-slot=floating-toc-trigger]`, `data-placement`                                            |
| Bar     | `span[aria-hidden][data-slot=floating-toc-bar]`, `data-active`, `--floating-toc-level`                    |
| Content | cdk `Popover[data-slot=floating-toc-content]` > `div[data-slot=floating-toc-list]`, which scrolls         |
| Item    | cdk `Button[data-slot=floating-toc-item]`, `data-active`, `aria-current=location`, `--floating-toc-level` |

## Invariants

- Which section is read now is the state of the app: it passes `active` to bars and items.
- The box, the rows and the motion are those of `Dropdown`: the panel comes out of the bars (`@rivetjs/cdk/panel-motion`), one mark follows the pointer (`@rivetjs/cdk/row-mark`).
- The panel opens away from the side of the root. With `"hover"` it is not modal.
- A press on an item closes the list in both modes: after it the focus stays inside, which would hold a list opened by the pointer.

## Tests

- `libs/ui/tests/floating-toc{,.server}.test.tsx`; Chromium `libs/ui/tests-components/floating-toc.test.ts`; pages: ui-docs `floating-toc-*`.
