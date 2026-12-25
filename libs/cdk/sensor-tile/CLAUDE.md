# libs/cdk/sensor-tile

> **Keep this file current:** ALWAYS update this CLAUDE.md in the same change whenever code in this directory changes (APIs, layout, commands, invariants, gotchas).

`@rivetjs/cdk/sensor-tile`: a sensor's last day read by finger, one moment for a group, an alarm that brings a tile forward. Spec `docs/design/specs/2026-12-24-home-devices-design.md`. ui = `@rivetjs/ui/sensor-tile`.

## Files

- `curve.ts` pure: `sensorReader` (monotone cubic, last value holds, `null` = gap), `sensorCurve` → `{ path, y, value, band, stops, worst }` (240 steps, box `SENSOR_BOX`), `sensorMarks` (minutes per slot, 48), `sensorMarkHeight` (14 + min(30, minutes), none 5), `sensorIsOn`, `sensorLimit`.
- `time.ts` `createSensorTime(onChange)`: one `springValue` for all followers. Release 150 / 25 with the finger's speed.
- `attach.ts` `attachSensorTile(root, options)` → `{ press, cancel, input, key, blur, refresh, destroy }`, DOM contract in its header.

## Invariants

- Places in % of the element itself (dot fills the plot): no layout read, no container query while a finger moves. Text changes by `setText` (same node); value and note need fixed boxes with `contain: size layout` that are no flex / grid items, else every frame lays out the page; plot width is read once per drag.
- Controller owns text of value + note, `data-reading / held / level / raised / lowering`, `data-ahead` on marks. ui must not bind them after the first picture.
- `data-raised` = layout (CSS `:has([data-raised])` on the group), written inside `reshaper.run`: raise 210 / 28, back 240 / 31. `data-lowering` = on its way back, still in front. For an alarm the drawings are `stays` (fade unstretched), the pool a `foot` (water comes from the floor that is seen). Group `min-height` is held while an alarm is on.
- Water: `isFlooded`, spring 26 / 8 up, 14 / 8 down; waves = one 2.6 s animation that lies down. 0 frames after it.
- Reading by keys ends on Escape / blur, never by time.
- Tiles of a cold group join when `onChange(true)` wakes them (ui: signal in the group context).
- Tests: `../tests/sensor-tile.test.ts`, `../tests/sensor-tile.browser.test.tsx`; ui `libs/ui/tests/devices-set*.test.tsx`.
