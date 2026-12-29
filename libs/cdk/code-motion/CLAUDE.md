# libs/cdk/code-motion

> **Keep this file current:** ALWAYS update this CLAUDE.md in the same change whenever code in this directory changes (APIs, layout, commands, invariants, gotchas).

`@rivetjs/cdk/code-motion`: `attachCodeMotion(root, parts, { isAnimated })` → `{ destroy }`. Parts are CSS selectors. ui = `InputOTP` (`libs/ui/src/utils/code-motion.ts`).

## Invariants

- Watches, never writes digits: one `MutationObserver` over the row (children, text, `data-active` / `data-invalid` / `data-confirmed`), what was seen a moment ago is kept as copies for the way out. Its own changes are taken off the queue at the end (`takeRecords`).
- Frame = a copy of the box without its fill, only while it glides. The box it goes to shows its own look without `data-active` meanwhile (inline `border-color`, `box-shadow`, `outline`), with its transitions off for that one step.
- Several digits at once: 35 ms apart in, 30 ms apart out, last first.
- Result: rest look by CSS alone; `dress` hands over the font of a digit and the corners of a box, also without motion. On its way out it is a copy over the boxes.
- At rest: no styles of ours, no animations, no copies (tests).

## Tests

- `../tests/code-motion.browser.test.tsx`; ui `libs/ui/tests/input-otp.test.tsx`, `libs/ui/tests-components/reanimate.test.ts`.
