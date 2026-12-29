# libs/cdk/sensor-tile

> **Keep this file current:** ALWAYS update this CLAUDE.md in the same change whenever code in this directory changes (APIs, layout, commands, invariants, gotchas).

`@rivetjs/cdk/sensor-tile`: a sensor's last day read by finger, one moment for a group, an alarm that brings a tile forward. Spec `docs/design/specs/2026-12-24-home-devices-design.md`. ui = `@rivetjs/ui/sensor-tile`.

## Files

| File           | What                                                                                                             |
| -------------- | ---------------------------------------------------------------------------------------------------------------- |
| `types.ts`     | words, options, controller                                                                                       |
| `attach.ts`    | `attachSensorTile(root, options)` → `{ press, cancel, input, key, blur, refresh, destroy }`. Start here          |
| `reader.ts`    | one moment on the tile: window, dot, marks                                                                       |
| `words.ts`     | value and note at that moment                                                                                    |
| `mark-pull.ts` | a finger on marks: which one it is on                                                                            |
| `room.ts`      | an alarm: the tile gets larger, the others make room                                                             |
| `water.ts`     | water on the floor and its waves                                                                                 |
| `parts.ts`     | finds the parts by attribute                                                                                     |
| `time.ts`      | `createSensorTime(onChange)`: one `springValue` for all followers. Release 150 / 25 with the speed of the finger |
| `history.ts`   | pure: `sensorReader` (monotone cubic, last value holds, `null` = gap)                                            |
| `curve.ts`     | pure: `sensorCurve` → `{ path, y, value, band, stops, worst }` (240 steps, box `SENSOR_BOX`)                     |
| `limits.ts`    | pure: `sensorLimit`, which limit a value is over                                                                 |
| `events.ts`    | pure: `sensorMarks` (minutes per slot, 48), `sensorMarkHeight` (14 + min(30, minutes), none 5), `sensorIsOn`     |

## Markup

```
[data-sensor-group]            optional: all tiles in it make room for one that has an alarm
  [data-sensor-tile]           gets data-raised (first value by the server), data-lowering, data-reading, data-held, data-level
    [data-sensor-name], [data-sensor-value], [data-sensor-note], [data-sensor-extra]   places, also for content of the app
      [data-sensor-value-text], [data-sensor-note-text]   on the place itself or in it: words are written here, nowhere else
    [data-sensor-plot]         the time from its left edge to its right one, in every language
      [data-sensor-line]       the drawing, pale while data-reading
      [data-sensor-window] > * > *   two windows and a place for a copy of the drawing: the time up to the finger
      [data-sensor-marks] > *  or marks, one per slot; get data-ahead
      [data-sensor-dot]        fills the plot; what is seen of it stands in its first corner
    [data-sensor-pool]         stands on the floor of the tile and cuts what is in it
      [data-sensor-water]      slides up from under it; [data-sensor-wave] in it move for a moment
    [data-sensor-input]        keys and assistive technology
```

## Invariants

- Places in % of the element itself (dot fills the plot): no layout read, no container query while a finger moves. Text changes by `setText` (same node); value and note need fixed boxes with `contain: size layout` that are no flex / grid items, else every frame lays out the page; plot width is read once per drag.
- Parts are looked up when needed (`ownPart`), all may be missing or late; no plot = the tile is the time. Words only into `[data-sensor-value-text]` / `[data-sensor-note-text]` (on the place itself = own width, or a piece in it = as wide as the words); `onView` tells them to an app. `[data-sensor-extra]` slides with the words. The copy of the line has its own ids (`cloneWithoutIds`).
- Controller owns text of value + note, `data-reading / held / level / raised / lowering`, `data-ahead` on marks. ui must not bind them after the first picture.
- `data-raised` = layout (CSS `:has([data-raised])` on the group), written inside `reshaper.run`: raise 210 / 28, back 240 / 31. `data-lowering` = on its way back, still in front. For an alarm the drawings are `stays` (fade unstretched), the pool a `foot` (water comes from the floor that is seen). Group `min-height` is held while an alarm is on.
- Water: `isFlooded`, spring 26 / 8 up, 14 / 8 down; waves = one 2.6 s animation that lies down. 0 frames after it.
- Reading by keys ends on Escape / blur, never by time.
- Tiles of a cold group join when `onChange(true)` wakes them (ui: signal in the group context).
- Tests: `../tests/sensor-tile.test.ts`, `../tests/sensor-tile.browser.test.tsx`; ui `libs/ui/tests/sensor-tile-parts.test.tsx`, `devices-set*.test.tsx`.
