# libs/cdk/watering

> **Keep this file current:** ALWAYS update this CLAUDE.md in the same change whenever code in this directory changes (APIs, layout, commands, invariants, gotchas).

`@rivetjs/cdk/watering`: what an irrigation controller will do tonight. Spec `docs/design/specs/2026-12-24-home-devices-design.md`. ui = `@rivetjs/ui/watering-zones`.

## Files

- `plan.ts` pure: `startWatering`, `runWatering(options, minutes)` (next event worked out, same result in any steps; simulation for demos + tests), `planWatering` (what happened + the rest, `end`, `needs`, `litres`, `rests`), `pressureAt`, `wateringMinutes`.
- `picture.ts` pure: pieces, span, marks of the axis (≤ 4), pressure curve + limits (`PRESSURE_VIEW`), handles (`KNOB` = 27 % high), `movePressure` (limits stay 0.4 bar apart), `pressureLimits(pump)` (how far each goes, from `full`).
- `lanes.ts` `attachWateringLanes` → `{ refresh, press, key, destroy }`. DOM contract in its header.
- `water.ts` `createWaterScene(plan, stateOf)` → `{ step, under, over, rain }` for `attachHomeMap` of `../home-plan`.

## Invariants

- Every part is optional and may come, go or be made again: `refresh()` looks for all of them (`look`) and moves the drawn `<rect>`s into a new row. ui keeps the rows while the list of ids is the same; a zone that comes or goes makes all of them again.
- A press on a control of an app inside a row is not a drag (`controlIn`).
- Minutes since the start everywhere; no clock of its own. Progress = app.
- `failed`: `since` = when the pump began to rest; the line is red from there.
- A frame writes SVG attributes + transforms, no layout. 0 frames at rest.
- While a finger holds a lane the axis does not shrink; held minutes are not rounded, so the end stays under the finger. The app hears whole minutes, once each, then once `isDone`.
- Cancelled drag = old value `isDone`.
- Rows `touch-action: pan-y`, handles `none`. Overlays over the lanes need `pointer-events: none`.
- `rx`, `vector-effect` of shapes shown again by `use`: set them on the shape itself, colours on the `use` (copies do not match selectors of their new place in every browser).

## Tests

- `../tests/watering.test.ts` (forecast), `../tests/watering.browser.test.tsx` (finger, keys, progress, rest), `../tests/home-map.browser.test.tsx` (water); ui `libs/ui/tests/watering-zones*.test.tsx`, docs examples `watering-zones-*`.
