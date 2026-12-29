# libs/ui/src/components/chat-message-actions

> **Keep this file current:** ALWAYS update this CLAUDE.md in the same change whenever code in this directory changes (APIs, layout, commands, invariants, gotchas).

`@rivetjs/ui/chat-message-actions`: the small buttons under a message: copy it, say if it helped, or an action of the app. Rivet-authored.

## Markup

| Part     | Element                                                                                                           |
| -------- | ----------------------------------------------------------------------------------------------------------------- |
| root     | `div[role=group][data-slot=chat-message-actions]`, named "Message actions"                                        |
| Action   | ui `Button[data-slot=chat-message-action]`, ghost, `sm`, for one icon                                             |
| Copy     | an Action with `data-copy-button`; `data-copied` while it shows that it worked                                    |
| Feedback | `span[role=group][data-slot=chat-message-feedback]`, `data-value` `up` or `down`: two Actions with `aria-pressed` |

## Invariants

- `Copy` shows its result with attributes only (`utils/copy-feedback.tsx`): the icon leaves and a check draws itself by CSS. No signal, nothing runs before the press.
- `Feedback`: the chosen thumb stays, the other one leaves and the actions behind it close up, all by CSS from `data-value`. Only the hop is a script.

## Tests

- `libs/ui/tests/chat-message-actions{,.server}.test.tsx`; pages: ui-docs `chat-message-actions-*`.
