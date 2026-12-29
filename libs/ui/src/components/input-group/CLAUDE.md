# libs/ui/src/components/input-group

> **Keep this file current:** ALWAYS update this CLAUDE.md in the same change whenever code in this directory changes (APIs, layout, commands, invariants, gotchas).

`@rivetjs/ui/input-group`: one field with something before or after the text, on `@rivetjs/cdk/group`.

## Markup

| Part                       | Element                                                                                           |
| -------------------------- | ------------------------------------------------------------------------------------------------- |
| root                       | cdk `Group`, `data-slot=input-group`                                                              |
| Input                      | cdk `Input`, `data-slot=input-group-input`                                                        |
| TextArea                   | cdk `TextArea`, `data-slot=input-group-textarea`                                                  |
| Prefix, Suffix             | `div[data-slot=input-group-prefix]`, `div[data-slot=input-group-suffix]`                          |
| `InputGroupPasswordToggle` | ui `Button`, `data-slot=input-group-password-toggle` (`data-visible`) > `span[data-password-eye]` |

## Invariants

- `InputGroupPasswordToggle` is a named export, not a member of `InputGroup`: as a member every input group would load Button, press and the eye (+10.7 KB before the first input).
- A click beside the field focuses its `input` or `textarea`. Enter or Space on a button in the group is a click without `detail`: the focus stays on the button.
- The toggle works on the first input beside it. Only its `type` changes, text and focus stay (`@rivetjs/cdk/password-reveal`, loaded at the first touch of the page). The server prints the hidden state.
- The line through the eye is CSS (`--input-group-line`): lucide `Eye` with a band cut out by a mask, and the last stroke of lucide `EyeOff` in it.
- Variant: own prop, else the one of the `TextField` around it.
- The class of a cdk part is a function only when a prop it depends on is live; otherwise it stays a plain text.
- `slotProbing` (server): the root answers with its children only, `Input` hands `id` and `slot` to the cdk Input, so the Label points at the right id.

## Tests

- `libs/ui/tests/input-fields{,.server}.test.tsx`, `password-toggle.test.tsx`; Chromium `libs/ui/tests-components/input-group-buttons.test.ts`; pages: ui-docs `input-group-*`.
