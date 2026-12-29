# libs/cdk/ticket-stub

> **Keep this file current:** ALWAYS update this CLAUDE.md in the same change whenever code in this directory changes (APIs, layout, commands, invariants, gotchas).

`@rivetjs/cdk/ticket-stub`: `attachTicketStub(root, options)` → `{ state, press, cancel, tear, reset, destroy }`. Base = `../gestures` (`attachDrag`, `attachHold`, `springValue`, focus). ui = `@rivetjs/ui/ticket-stub`. Spec `docs/design/specs/2026-12-24-small-components-design.md`.

## DOM contract

- `[data-ticket-stub data-state data-torn]` > `[data-ticket-main tabindex=-1]` ⊃ `[data-ticket-stamp]`, `[data-ticket-part]` (button, `touch-action: none`), `[data-ticket-status]`.
- The first stamp in the main part is stamped: ui puts one of an app before its own and hides its own by CSS. ui attaches anew when the app draws another stub.
- States: `whole` → `waiting` (part off, `onTear` runs) → `used` | `failed` (part back, can be torn again). `data-torn` = the part has fallen: CSS hides it.
- Where the main part rests (`translateY`) is CSS of `waiting` / `used`; the controller reads it and slides there.

## Invariants

- `onTear` exactly once per ticket; not at all with `tear({ isConfirmed: true })`, which also works while `isDisabled`. What it was rejected with goes to `onStateChange("failed", error)` and to `errorMessage` as a function. `turn` counts tickets: the answer to an older one is dropped after `reset()` / `destroy()`.
- Hinge = the corner far from the finger, chosen only while nothing is open.
- The loose part is `position: fixed`: no box clips it, the page does not get longer. `shift` corrects for a transformed ancestor (there the page can get longer while it falls).
- `reset()` / `destroy()` put the loose part back first: letting go of a loose part uses the ticket.
- Finger that rests 420 ms tears slowly (single pointer without a path, WCAG 2.5.7), off early = back. A tap gives a small tug and never tears; the caller calls `tear()` for a click with `detail 0` (key, screen reader).

- Waits stand in the first keyframe (`animateAfter`), never in `delay`.

## Tests

- `../tests/ticket-stub.browser.test.tsx`; ui `libs/ui/tests/small-set{,.server}.test.tsx`; cold first press: ui-docs examples `ticket-stub-*`.
