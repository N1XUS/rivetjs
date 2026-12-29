# libs/ui/src/components/chat-list-view

> **Keep this file current:** ALWAYS update this CLAUDE.md in the same change whenever code in this directory changes (APIs, layout, commands, invariants, gotchas).

`@rivetjs/ui/chat-list-view`: the list of conversations beside a chat. Rivet-authored.

## Markup

| Part                                    | Element                                                                                     |
| --------------------------------------- | ------------------------------------------------------------------------------------------- |
| root                                    | `div[data-slot=chat-list-view][data-variant]`                                               |
| Item                                    | cdk `Link` with `href`, else cdk `Button`; `data-slot=chat-list-view-item`, `data-current`  |
| Icon, ItemContent, Title, Preview, Meta | `span`                                                                                      |
| Section                                 | `div[data-slot=chat-list-view-section]`, a heading above conversations that belong together |

## Invariants

- The root is no landmark: the app puts it into a `nav` with a name.
- `isCurrent` gives `aria-current` `page` on a link and `true` on a button. The functions for it are made in the body of Item, so that a page from the server keeps them.

## Tests

- `libs/ui/tests/chat-list-view{,.server}.test.tsx`, types `ai-chat.types.tsx`; pages: ui-docs `chat-list-view-*`.
