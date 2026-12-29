# libs/ui/src/components/chat-conversation

> **Keep this file current:** ALWAYS update this CLAUDE.md in the same change whenever code in this directory changes (APIs, layout, commands, invariants, gotchas).

`@rivetjs/ui/chat-conversation`: the messages of a chat in a box that scrolls, starts at the newest one and stays there while answers grow. Rivet-authored.

## Markup

| Part         | Element                                                                                                                                                   |
| ------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| root         | `div[role=log][data-slot=chat-conversation]`, `data-chat-viewport`, `data-at-bottom`, `aria-busy` while an answer is written; one inner `div` (the stack) |
| Content      | `div[data-slot=chat-conversation-content]`                                                                                                                |
| Time         | `div[data-slot=chat-conversation-time]`                                                                                                                   |
| ScrollAnchor | `div[aria-hidden][data-slot=chat-conversation-scroll-anchor]`                                                                                             |
| ScrollButton | `div[data-slot=chat-conversation-scroll-button-container]` > ui `Button[data-slot=chat-conversation-scroll-button]`                                       |

## Invariants

- Staying at the end is CSS: the root scrolls with `flex-direction: column-reverse`, so the browser opens it at the end and keeps it there. Nothing runs at load or per token. The one inner stack keeps the order of the document.
- `data-at-bottom` is `"true"` from the server. With `scrollButton` the `scroll` handler of the root (`syncAtBottom` of `@rivetjs/cdk/chat`) updates it, and CSS shows the button only without it.
- Without `scrollButton` the root has no handler at all: a conversation without the button is static markup. That one handler once started about 80 KB on a static page.
- `isGrouped`: CSS alone reads who follows whom (`.chat-message--user + .chat-message--user`), so a new message regroups its neighbours without a script. Pictures slide on with `@starting-style` once the page has been there.

## Tests

- `libs/ui/tests/chat-conversation{,.server}.test.tsx`; Chromium `libs/ui/tests-components/chat-groups.test.ts`; pages: ui-docs `chat-conversation-*`.
