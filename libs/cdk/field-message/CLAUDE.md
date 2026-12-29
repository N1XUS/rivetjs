# libs/cdk/field-message

> **Keep this file current:** ALWAYS update this CLAUDE.md in the same change whenever code in this directory changes (APIs, layout, commands, invariants, gotchas).

`@rivetjs/cdk/field-message`: `moveFieldMessage` (`motion` of the cdk `FieldError`), `nudgeField(element, push?)`. ui loads it on demand (`libs/ui/src/utils/field-message.ts`).

## Invariants

- Whoever renders the message puts it in and takes it out; the module sees it in a `MutationObserver` before the next picture, puts the old picture back for one measurement and glides the rest (`../gestures/glide.ts`). All fields of one step = one change = two layouts.
- Help text = `[slot=description]`, hidden by CSS while the field is invalid. It leaves upwards as a copy, comes back when the message goes.
- Another reason in the same element = `swapText`; only for a message that is one text. Anything else changes at once.
- A field is nudged only by a send (`submit`, `invalid`) or a commit (`change`) that fails, never by `input`.
- In the first picture nothing moves. Reduced motion, hidden tab, forced colours: at once (`changesAtOnce`).
- What follows may be pressed at that moment (a button with its own `transform`): `glide` moves it by `translate`.

## Tests

- `../tests/field-message.browser.test.tsx`; ui `libs/ui/tests/field-error*.test.tsx`; examples `field-error-*`.
