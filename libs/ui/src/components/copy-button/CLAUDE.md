# libs/ui/src/components/copy-button

> **Keep this file current:** ALWAYS update this CLAUDE.md in the same change whenever code in this directory changes (APIs, layout, commands, invariants, gotchas).

`@rivetjs/ui/copy-button`: a `Button` that copies a text and says how it went. Behaviour = `copyWithStatus` of `@rivetjs/cdk/clipboard`. Spec `docs/design/specs/2026-12-23-voice-components-design.md`.

## Markup

```
button[data-slot=copy-button]           data-status="copied" | "refused", none at rest
  span[data-slot=copy-button-icon]      the icon, the check and the alert; styles show one of them
  TextSwap                              the label, only when there is one
span[data-slot=copy-button-status]      role="status", unseen: the message
Tooltip[data-slot=copy-button-message]  the message for the eyes
```

## Invariants

- Nothing runs before the first press. The server prints the button at rest.
- Refused: the text of `source` is selected, so Ctrl+C and Cmd+C still work.
- The message is emptied before each copy, or a screen reader would not say the same one twice.
- The tooltip shows only what the button cannot say itself: every refusal, and "Copied" without a label. It keeps its words while it fades out.
- The same state twice in a row starts the motion of the icon again.
- `icon` is read once: every read makes its elements anew.

## Tests

- `libs/ui/tests/copy-button{,-again,.server}.test.tsx`; pages: ui-docs `copy-button-*`.
