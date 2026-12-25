# libs/cdk/home-plan

> **Keep this file current:** ALWAYS update this CLAUDE.md in the same change whenever code in this directory changes (APIs, layout, commands, invariants, gotchas).

`@rivetjs/cdk/home-plan`: `attachHomePlan(root, options)` → `{ update, turnBy, destroy }` + pure plan functions for server markup. Canvas 2D, no engine. ui = `@rivetjs/ui/home-plan`. Spec `docs/design/specs/2026-12-24-home-components-design.md`.

## Files

- `plan.ts` types + geometry: `homeBounds`, `homeView` (what the flat camera sees; ui CSS does the same sum), `lightShape` (rays to every wall end), `sunShape`, `openPart`, `homeDevices`, `lampPoints`, `LIGHT_FALL`.
- `colors.ts` `homePaint(card, given)`: five colours in, all others derived; `mixPaint` for a change of look.
- `draw.ts` `createHomePainter(plan, document)` → `{ at, aim, draw, ground, onFloor, things }`; `draw` = `ground(context, moment, paint)` + `things()`, between them `onFloor(paint, z?)` draws in floor units (the pale veil over other rooms is part of `ground`: fade such drawings yourself): light masks once per lamp (cropped to its reach), walls / furniture / lamps back to front, `drawMarks` = dots of blinds + doors that were asked or did not answer.
- `garden.ts` optional garden (`HomePlanShape.garden`: lot, zones, trees, bushes, well): `gardenPaint` (four colours in), `bedRows`, `zoneHeads` (sprinklers), `createGarden(plan)` = a `HomeAddition` for `createHomePainter(plan, page, addition)`. `attachHomePlan` never imports it.
- `map.ts` home + garden from one side (yaw −18°, ground × 0.66, walls × 0.62): pure `homeMapView / Shape / Point / Part`, `attachHomeMap(root, { plan, place, step, under, over, onPress })` → `{ update, wake, destroy }`; ground + standing things = two kept pictures, redrawn only for size, colours, camera. Used by `watering/water.ts`, `rover-map/scene.ts` + ui `home-plan/home-map.tsx` (server SVG with the same numbers; hooks `under` / `over` with a pen for the first picture).
- `attach.ts` springs, finger, keys, colours, places of the parts.

## DOM contract

- `[data-home-plan-canvas]` (required), `-room`, `-tag`, `-device` (value = id), `-controls` (no turn from here).
- Reads `--home-plan-card / floor / walls / furniture / light` in any CSS form (through `color` of the canvas).
- Writes: `transform` on tags + devices, `clip-path` on rooms (only at rest), `--stand` on tags, `data-live` (first canvas picture is there), `data-view`, `data-dragging`, `data-tone`, `data-floor-tone`.

- Map: `[data-home-map-canvas]`, optional `[data-home-map-top]` (second canvas above the buttons, gets `over`), `[data-home-map-part=id]` (own left / top at rest, `translate` only while the camera moves); writes `data-live`; also reads `--home-plan-grass / leaf / soil / water / accent / lost`.

## Invariants

- A plan without a garden draws the same pixels as before the garden came (compared 2026-12-24, five cameras).
- The box of a map has the shape `homeMapShape(plan, places)`; server and canvas then agree at any size.
- One frame loop (`../effects/loop.ts`). Springs have no `draw`: every frame reads them all. 0 frames at rest, off screen, hidden tab; only an asked device pulses.
- First canvas picture = present values, flat: same as the server SVG. Stands up 700 ms after it was seen.
- `plan` is read once.
- Turn: 0.42° / px from the first pixel, vertical = page; release at yaw + v × 0.32, 900° / s at most. Button ± 90°, arrow keys ± 30°, presses add up.
- Springs (stiffness / damping): stand 120 / 17, lie down 190 / 26, turn 120 / 19, run on 34 / 11.5, rooms 210 / 27 (one spring per room, `moment.open[id]` = its share; the camera is their sum, so from one room to the next it glides, and turns round half way), door 160 / 17. Lamp 13 / s, blind 0.62 / s, look 260 ms (= `--duration-slow`, the card fades with it).
- Rooms are rectangles; home outline is free.
- Without a 2D context nothing is attached: server picture + buttons stay.

## Tests

- `../tests/home-plan.test.ts` (geometry, colours), `../tests/home-plan.browser.test.tsx` (pixels, turn, zoom, rest), `../tests/home-map.browser.test.tsx` (map, camera, press, water; plan = `../tests/home-fixture.ts`); ui `libs/ui/tests/home-set*.test.tsx`, docs examples `home-plan-*`.
