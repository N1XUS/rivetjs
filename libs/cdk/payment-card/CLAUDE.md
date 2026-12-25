# libs/cdk/payment-card

> **Keep this file current:** ALWAYS update this CLAUDE.md in the same change whenever code in this directory changes (APIs, layout, commands, invariants, gotchas).

`@rivetjs/cdk/payment-card`: `attachPaymentCard(root, { onAim, onTurn, onRest, isSilent })` → `{ isBack, angle, press, turn, freeze, destroy }`; `settleDigits(element, text, isInstant?)`. Base = `../gestures`. ui = `@rivetjs/ui/payment-card` (details, copying, freezing with a promise). Spec `docs/design/specs/2026-12-24-finance-components-design.md`.

## Files

- `attach.ts` turn + frost on the page. `frost.ts` strokes, pure. `digits.ts` running digits.

## Invariants

- One spring (`spin`, degrees) moves everything; the tilt is samples read inside its pose, never a second writer of `transform`. Both flights end together (samples are padded).
- Faces change by `visibility` at 90 degrees: Safari shows parts of a face that looks away. CSS needs `backface-visibility: hidden` too.
- `onAim` = where it goes (ask for details), `onTurn` = what is seen, `onRest` = it lies still (take details away). Aim changes under the finger at 90 degrees.
- `press(click)` turns, clicks on buttons do not. No `onTap`: on a resumed page the `pointerup` may never come, the click always does.
- At rest the angle is below 360.
- Canvas exists only while frozen. Its colour is the CSS `color` of `[data-card-frost]`, read when it freezes. Same seed = same frost.
- No layout read anywhere.

## Tests

- `../tests/payment-card.browser.test.tsx`; ui `libs/ui/tests/payment-card.server.test.tsx`; production pages: ui-docs examples `payment-card-*`.
