# libs/cdk/energy-flow

> **Keep this file current:** ALWAYS update this CLAUDE.md in the same change whenever code in this directory changes (APIs, layout, commands, invariants, gotchas).

`@rivetjs/cdk/energy-flow`: where the power of a home goes. Spec `docs/design/specs/2026-12-24-home-devices-design.md`. ui = `@rivetjs/ui/energy-flow`.

## Files

- `picture.ts` pure: `energyFlows` (sun → home → battery → grid; battery before grid; car through the home), `energyGrid`, `energyAt` / `energyMix`, `energyPlaces`, `energyLayout` (326 px wide box, one scale per day, widest 27 px), `energyRibbons` (path + width + dots; 0 = none, min 2), `energyDay` (area + line between two moments).
- `attach.ts` `attachEnergyFlow` → `{ press, cancel, input, goNow, refresh, destroy }`, `energyDotPlace` (server writes the same). DOM contract in its header.

## Invariants

- Text boxes = fixed, `contain: size layout`, no flex / grid items (else every frame lays out the page); a stream without power = `visibility` on the path, no attribute selector.
- SVG on both sides, no canvas. A frame writes at most 8 × (2 `d` + 2 widths), 5 texts, one transform; nothing is measured except the width when a drag starts.
- Drag 1:1 from where it was grabbed; release 120 / 22 to value + 0.16 s × speed, within 0.35 h of now = now; tap 170 / 26; Now 90 / 19; keys 320 / 36, half hours.
- The slider is told only where the time goes (`mark`), never on the way or on attach: the key that wakes a cold page has already moved it, and the next key counts from the goal.
- Drift = browser animation of `stroke-dashoffset`, 34 px / s, 4.5 s steady + 1.8 s to rest at a multiple of the gap (16): the picture at rest is the server's. First drift = CSS in ui. No script loop.
- New data: from the picture painted last to the new one, 320 / 36. Now moves along unless somebody looks elsewhere.
- Tests: `../tests/energy-flow.test.ts`, `../tests/energy-flow.browser.test.tsx`; ui `libs/ui/tests/devices-set*.test.tsx`.
