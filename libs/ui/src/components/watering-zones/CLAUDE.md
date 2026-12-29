# libs/ui/src/components/watering-zones

> **Keep this file current:** ALWAYS update this CLAUDE.md in the same change whenever code in this directory changes (APIs, layout, commands, invariants, gotchas).

`@rivetjs/ui/watering-zones`: the watering of a garden this evening: which zone, when, how long. Forecast and lanes = `@rivetjs/cdk/watering`, canvas = `attachHomeMap` of `@rivetjs/cdk/home-plan`, first picture = `../home-plan/home-map.tsx`. Spec `docs/design/specs/2026-12-24-home-devices-design.md`.

## Files

| File                                          | What                                                                                   |
| --------------------------------------------- | -------------------------------------------------------------------------------------- |
| `root.tsx`, `root-props.ts`                   | `WateringZones`: puts everything together. Start here                                  |
| `model.ts`                                    | everything the parts read, made of the files below                                     |
| `evening.ts`, `zone-list.ts`                  | the forecast (`planWatering`) and its answers; the ids of the zones                    |
| `time-axis.ts`                                | connects the axis on the page with the cdk lanes, also one that comes later            |
| `formats.ts`, `sentences.ts`, `labels.ts`     | numbers, times and amounts; whole sentences; our English words                         |
| `limits.ts`                                   | how far each setting goes                                                              |
| `settings-view.ts`                            | which page of the settings is open, and the focus on the way                           |
| `start-stop.ts`                               | start, stop and what was asked                                                         |
| `watering-state.ts`, `context.ts`, `slots.ts` | what an app gets; what the root shares, `useWateringZones`, `useWateringZone`; classes |
| `first-picture.ts`, `pieces.tsx`              | what lanes and pump show before any code runs                                          |
| `garden-map.ts`                               | the canvas of the garden with its water                                                |
| `stage.tsx`                                   | Stage, Map, MapZone                                                                    |
| `settings.tsx`, `setting-pages.tsx`           | Settings, Setting; the two pages: of all, of one zone                                  |
| `sentence.tsx`, `actions.tsx`                 | Sentence; Actions, StartButton, SettingsButton                                         |
| `timeline.tsx`                                | Timeline, Zones, Axis                                                                  |
| `zone.tsx`, `zone-parts.tsx`                  | Zone; ZoneName, ZoneLane, ZoneValue                                                    |
| `pump.tsx`                                    | Pump, PumpName                                                                         |

## Invariants

- The forecast is a pure function: pauses, soaking and rests of the pump are seen before they happen. What really happens comes from the app as `progress`; no clock here pretends that a valve answered.
- Without children the root is made of its public parts. The rows of `Timeline` (Zones, Pump, Axis) keep their order: one grid.
- Lanes depend on the list of ids, never on the zones themselves: other minutes keep them. A zone that comes or goes makes them again; a `<For>` would keep them then, and costs every page 5.7 KB.
- The page is complete before any code runs: `first-picture.ts` calculates the same places as cdk `attachWateringLanes`.

## Tests

- `libs/ui/tests/watering-zones{,.server}.test.tsx`; cdk `libs/cdk/tests/watering*.test.*`; ui-docs examples `watering-zones-*`, `home-garden`.
