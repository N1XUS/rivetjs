# libs/cdk/rover-map

> **Keep this file current:** ALWAYS update this CLAUDE.md in the same change whenever code in this directory changes (APIs, layout, commands, invariants, gotchas).

`@rivetjs/cdk/rover-map`: robots on the map of `../home-plan`. Spec `docs/design/specs/2026-12-24-home-devices-design.md`. ui = `@rivetjs/ui/rover-map`.

## Files

- `path.ts` pure: `roverPath` (A* on squares of 4 units + string pulling between parts, lanes inside them), `roverAt(path, distance)`, `roverArea`. For estimates, demos, tests; a real robot reports its track.
- `scene.ts` `createRoverScene(plan, read)` → `{ step, under, over }` for `attachHomeMap`; `ROVER_WIDTH`, `ROVER_SIZE` (server SVG of ui uses both).

## Invariants

- New state object = new report; same object = nothing new.
- Glide: even speed along the track, over the time between the last two reports (≤ 1.5 s, `performance.now()`: frames do not count time at rest).
- `goesOn`: new track begins with the old one but for its last point → drawn length stays. Else straight to the new place.
- 0 frames once every robot is where it was reported.
- Robot is drawn in `over` (second canvas `[data-home-map-top]`): never behind a name. Track, picks, dock in `under`.
- Picks: tint in a home, outline in a garden (a tint on grass does not read).

## Tests

- `../tests/rover-map.test.ts` (ways), `../tests/rover-map.browser.test.tsx` (pixels, glide, rest); ui `libs/ui/tests/rover-map*.test.tsx`, docs examples `rover-map-*`, `home-garden`.
