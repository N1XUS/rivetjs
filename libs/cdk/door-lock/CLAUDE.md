# libs/cdk/door-lock

> **Keep this file current:** ALWAYS update this CLAUDE.md in the same change whenever code in this directory changes (APIs, layout, commands, invariants, gotchas).

`@rivetjs/cdk/door-lock` (`index.tsx` → `attach.ts`): `attachDoorLock(button, options)` → `DoorLockController` (`show` `press` `click` `key` `cancel` `destroy`). Spec `docs/design/specs/2026-12-24-home-components-design.md`. ui: `door-lock`. On `gestures` `attachHold` + `springValue`.

## Invariants

- Only a full hold (700 ms, slack 14 px), a key held as long, or two presses without a pointer (`detail === 0` / key up early, 4 s) unlock. Tap, mouse click, scroll never do (`touch-action: pan-y` on the button, `pointercancel` = let go).
- The finger that ends a hold sends no click (`attachHold` swallows it): a quick lock is not locked again.
- `onUnlock` before `onConfirm(false)`: words change once.
- Ring = stroke-dashoffset in px of a circle dashed once (length from its `r`). Empty = 1.2 lengths (round end gone). Every new run starts from the computed offset; the old animation is cancelled after the new one plays.
- Shackle spring is written inline at attach: markup may lift it by state, but it moves only with `show("unlocked" | "locked")`, never while asked.
- Reduced motion: hold ring still fills, the rest jumps.
- Tests `../tests/door-lock.browser.test.tsx` (real touch / mouse through CDP); ui `home-set.test.tsx`.
