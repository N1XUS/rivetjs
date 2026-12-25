# libs/cdk/money-pots

> **Keep this file current:** ALWAYS update this CLAUDE.md in the same change whenever code in this directory changes (APIs, layout, commands, invariants, gotchas).

`attachMoneyPots(root, options)` → `{ amounts, held, press, key, choose, refresh, destroy }`; pure `potLevel`, `GOAL_LEVEL`. ui = `@rivetjs/ui/money-pots`. Spec `docs/design/specs/2026-12-24-finance-components-design.md`.

## Files

- `attach.ts` amounts, drop, gestures. `water.ts` surface of one pot on a canvas (28 tied points). `level.ts` level, shared with the server.

## Invariants

- A held drop is in no pot; the sum of pots + drops in the air never changes.
- Canvas only while something moves (`data-moving` on the tank); at rest `[data-pot-water]` is drawn by CSS and must look the same: top 2 px above the level at 40 %, full colour 4 px lower.
- One loop per root (`../effects/loop.ts` `startDrawing`): sleeps at rest, off screen, in a hidden tab.
- An amount in `pots` is shown only when it differs from the last one the app gave: what a drop did stays until then.
- Let go: over the water it falls from that place, under it it floats up (200 ms), elsewhere it is carried over the glass (190 to 380 ms by distance, soft start), then falls. 26 px above a finger, on the pointer of a mouse.
- Sideways or 200 ms rest lifts, up / down is the page's (`touch-action: pan-y`).

## Tests

- `../tests/money-pots.browser.test.tsx`; ui `libs/ui/tests/finance-set.server.test.tsx`; production pages: ui-docs examples `money-pots-*`, `showcase-finance`.
