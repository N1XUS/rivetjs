# cdk/layered-card

> **Keep this file current:** ALWAYS update this CLAUDE.md in the same change whenever code in this directory changes (APIs, layout, commands, invariants, gotchas).

- `attachLayeredCard(root, options) → controller`: card scrolls over sticky layer. Parts `data-layer-*` (list = header of `attach.ts`). Spec: `docs/design/specs/2026-12-23-touch-components-design.md` "LayeredCard".
- One number = where card is: > 0 scroll position, < 0 card moved down (`offset`). `placeNow()` reads it, `fly(to, velocity)` springs it, `letGo(velocity)` decides after finger / wheel.
- Two springs, one active: `slide` (≤ 0 both ends: card transform only, keyframes off main thread), `glide` (crosses into scroll: `scrollTop` per frame).
- `full` = card top − bar height; `away` = travel when layer in front (`leave` + shadow, `fold` − title height). Measured by ResizeObserver on view.
- Position changes: `ask()` = person (may be refused), `settle()` = write only, `go()` = write + move. Scroll only reports.
- `inert` on card children while away (`fold`: title stays reachable); focus → `[data-layer-close]` or back layer, then title button.
- Transform removed at rest (`position: fixed` inside card must work). `data-moving` = finger or spring; ui snap + `will-change` key on it.
- A finger that scrolled the card up and comes back past the top in one swipe pulls it down: `gestures/pull-on.ts` (shared with `pull-to-refresh`). It moves the card with `slide` only: a write to `scrollTop` ends a scroll of iOS.
- Wheel: `attachWheelPull` (cdk gestures) for the pull, own handler while layer in front.
- Reduced motion: `--layered-card-pull` stays off back layer, `reveal` jumps.
- Tests: `libs/cdk/tests/layered-card.browser.test.tsx` (≈ 15 s; `settled()` waits for `data-moving` to go).
- A place the scroll reaches is a fact: `arrive()` settles first, then tells `onPositionChange` (the app may answer with `go`, which must not start a flight). What a person asks for goes through `ask()`.
- Loading moves the card only when it is low; its end never moves a layer in front.
- In front, a turn of the wheel belongs to a list in the layer that can still scroll (decided when the turn begins); on the way back the rest of the momentum is swallowed.
