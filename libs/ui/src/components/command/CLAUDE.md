# libs/ui/src/components/command

> **Keep this file current:** ALWAYS update this CLAUDE.md in the same change whenever code in this directory changes (APIs, layout, commands, invariants, gotchas).

`@rivetjs/ui/command`: a palette over the page where people type what they want to do. Rivet-authored.

## Files

| File         | What                                                                                                                                 |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------ |
| `layers.tsx` | root, Backdrop, Container, Dialog: the way in and out, the filter                                                                    |
| `field.tsx`  | InputGroup, Input, ClearButton                                                                                                       |
| `list.tsx`   | List, Item, Group, Separator                                                                                                         |
| `parts.tsx`  | Header, Footer, Prefix, Suffix: a `div` with a class                                                                                 |
| `context.ts` | size for the dialog, motion for the list                                                                                             |
| `slots.ts`   | classes of the parts whose look has no choices                                                                                       |
| `focus.ts`   | the field has the focus at once, and a keyboard on a touch screen brings no focus rings. A `.ts` module, because it reads `document` |
| `index.ts`   | exports only                                                                                                                         |

## Markup

| Part                   | Element                                                                                                  |
| ---------------------- | -------------------------------------------------------------------------------------------------------- |
| root                   | cdk `DialogTrigger`, no element                                                                          |
| Backdrop, Container    | cdk `ModalOverlay[data-slot=command-backdrop]` > cdk `Modal[data-slot=command-container]`                |
| Dialog                 | cdk `Dialog[data-slot=command-dialog]` around a cdk `Autocomplete`                                       |
| Header, Footer         | `div[data-slot=command-header]`, `div[data-slot=command-footer]`                                         |
| InputGroup             | cdk `SearchField[data-slot=command-input-group]`, `data-empty`; in it Prefix, Input, ClearButton, Suffix |
| List                   | cdk `Menu[data-slot=command-list]`                                                                       |
| Group, Item, Separator | `Dropdown.Section`, `Dropdown.Item`, ui `Separator`                                                      |

## Invariants

- Motion is `attachDialogMotion` of the cdk at a quicker pace: out of the trigger in 200 ms, back in 130. Opened with a key it only fades in 90 ms, so typing can go on at once.
- The rows and the edge of the panel follow the typing (`@rivetjs/cdk/list-motion`), and one mark follows the pointer (`@rivetjs/cdk/row-mark`). Both load when a palette opens.
- A trigger that looks like a search field marks its icon `data-shared="search"`: the palette starts where that icon is, because `Prefix` carries the same mark.
- The focus stays in the field. The arrow keys move a virtual focus through the list.
- The collator of the default filter is made at its first use.
- `// @rivet-class-resolvers SLOTS` in `list.tsx` tells the build that no class of an app goes into the heading of a group: without it tailwind-merge would load.

## Tests

- `libs/ui/tests/context-menu-command{,.server}.test.tsx`; pages: ui-docs `command-*`.
