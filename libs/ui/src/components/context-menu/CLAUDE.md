# libs/ui/src/components/context-menu

> **Keep this file current:** ALWAYS update this CLAUDE.md in the same change whenever code in this directory changes (APIs, layout, commands, invariants, gotchas).

`@rivetjs/ui/context-menu`: a menu at the pointer on a right click or a long press. The rows are the parts of `../dropdown`.

## Markup

| Part      | Element                                                                                                    |
| --------- | ---------------------------------------------------------------------------------------------------------- |
| root      | cdk `MenuTrigger trigger="contextMenu"`, no element                                                        |
| Trigger   | `div[data-slot=context-menu-trigger]`, not focusable without `tabIndex`; `data-disabled` with `isDisabled` |
| Popover   | cdk `Popover`, `data-slot=context-menu-popover`                                                            |
| Menu      | `DropdownMenu`, `data-slot=context-menu-menu`                                                              |
| Separator | ui `Separator`                                                                                             |

## Invariants

- `isDisabled` is read once and leaves out the cdk trigger, so the menu of the browser appears and Popover draws nothing.
- The children of Trigger stand inside `ClearPressResponder`. Without it a button in the area takes the id and the attributes of the area.
- The area takes its handlers through `pressProps`, not `Pressable`: that one warns about an area that is not focusable.
- iOS sends no `contextmenu`: a long press opens the menu there. Other systems send the event themselves.
- Popover hands `popoverContextOf` to its menu. Without it the menu of a submenu opens a second panel in the wrong place.

## Tests

- `libs/ui/tests/context-menu-command{,.server}.test.tsx`.
