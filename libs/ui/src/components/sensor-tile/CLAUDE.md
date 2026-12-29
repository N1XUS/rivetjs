# libs/ui/src/components/sensor-tile

> **Keep this file current:** ALWAYS update this CLAUDE.md in the same change whenever code in this directory changes (APIs, layout, commands, invariants, gotchas).

`@rivetjs/ui/sensor-tile`: a sensor and its last day on a small tile, read with a finger; an alarm brings it forward. Behaviour = `@rivetjs/cdk/sensor-tile`. Spec `docs/design/specs/2026-12-24-home-devices-design.md`.

## Files

| File                                               | What                                                             |
| -------------------------------------------------- | ---------------------------------------------------------------- |
| `root.tsx`, `root-props.ts`                        | `SensorTile`: puts everything together. Start here               |
| `timeline.ts`                                      | the stretch of time shown, its hours (dev warning without `now`) |
| `readings.ts`                                      | curve, marks and limits out of the history                       |
| `alarm-state.ts`                                   | whether the alarm is on, and what its action does                |
| `sayings.ts`                                       | the words: at rest, under a finger, for an alarm                 |
| `picture.ts`, `tile-state.ts`                      | what the server draws first; what parts and apps read            |
| `behavior.ts`                                      | the cdk on the tile, attached with the first touch or change     |
| `context.ts`, `labels.ts`                          | what the root shares, `useSensorTile`; our English words         |
| `group.tsx`                                        | Group: one moment for all tiles in it                            |
| `pieces.tsx`                                       | the parts we draw without a function as child                    |
| `text.tsx`                                         | Name, Value, Note, Extra                                         |
| `plot.tsx`, `hours.tsx`, `water.tsx`, `action.tsx` | Plot, Hours, Water, Action                                       |

## Markup

```
Group            div[data-sensor-group]
  SensorTile     div[data-sensor-tile]     data-raised, data-level (first value only)
    Water        [data-sensor-pool] > [data-sensor-water] > [data-sensor-wave]
    Name         [data-sensor-name]
    Value        [data-sensor-value] > [data-sensor-value-text]
    Note         [data-sensor-note] > [data-sensor-note-text]
    Extra        [data-sensor-extra]
    Plot         [data-sensor-plot]        line, window, dot; or marks
    Hours, Action
    input        type=range [data-sensor-input]
```

## Invariants

- No script until the first touch; the server also draws a tile with an alarm.
- Pieces stand absolutely: the order in the markup moves nothing, a part can be left out.
- cdk writes words only into our own text; content of an app reads the state (`onView`).
- A function as child draws the tile itself; other children stand under Action.
- `data-raised`, `data-level`, `data-reading` are printed once, then the cdk writes them.

## Tests

- `libs/ui/tests/sensor-tile-parts.test.tsx`, `libs/ui/tests/devices-set*.test.tsx`; cdk `libs/cdk/tests/sensor-tile*.test.ts*`; ui-docs examples `sensor-tile-*`.
