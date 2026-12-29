# libs/ui/src/components/chat-message

> **Keep this file current:** ALWAYS update this CLAUDE.md in the same change whenever code in this directory changes (APIs, layout, commands, invariants, gotchas).

`@rivetjs/ui/chat-message`: the layouts of one message in a chat, an answer over the full width or the bubble of a person. Only markup: no state, no script. Rivet-authored.

## Markup

| Part                           | Element                                                                                                     |
| ------------------------------ | ----------------------------------------------------------------------------------------------------------- |
| Assistant, User                | `div[data-slot=chat-message]`, `data-role`, `data-actions`, `data-group-start`; Assistant: `data-streaming` |
| Avatar                         | `div[data-slot=chat-message-avatar]` > ui `Avatar`, or its markup without `src`; empty with `show={false}`  |
| Body, Bubble, Content, Actions | `div`, `data-slot=chat-message-<part>` (Actions: `chat-message-actions-row`)                                |
| Quote                          | `blockquote[data-slot=chat-message-quote]`: author and text, each a `data-flight-line`                      |
| Meta                           | `div[data-slot=chat-message-meta][data-message-line]`                                                       |

## Invariants

- The messages are plain `div`s without a role: the conversation around them is the `log`.
- `Avatar` without `src` and children is markup with the classes of `Avatar`. The effects of the ui Avatar would start a resumed page at load.
- When `isStreaming` ends, the row of actions fades in by a CSS transition on `data-streaming`, never at page load. The app has to keep the element of the message and update it in place.

## Tests

- `libs/ui/tests/chat-message{,.server}.test.tsx`; pages: ui-docs `chat-message-*`.
