---
title: Sensor tile
description: "The last day of a sensor under a finger, several sensors at the same moment, and an alarm that comes forward."
template: guide
status: experimental
related: [foundations/device-tile, foundations/day-axis, foundations/gestures, foundations/scrub-chart]
---

`attachSensorTile` reads a drawing you made with `sensorCurve` or `sensorMarks`. For a finished one, use [`SensorTile`](https://ui.rivetjs.severyn.pro/components/sensor-tile/) from `@rivetjs/ui`.

## The drawing

Pure functions: the server draws with them.

```ts check
import { sensorCurve, sensorMarks } from "@rivetjs/cdk/sensor-tile";

const hour = 3_600_000;
const to = Date.UTC(2026, 11, 24, 13, 10);

export const curve = sensorCurve({
  history: [
    { at: to - 24 * hour, value: 51 },
    { at: to - 8 * hour, value: 84 },
    { at: to, value: 52 },
  ],
  from: to - 24 * hour,
  to,
  limits: [{ value: 65, side: "above", level: "warning" }],
});
export const marks = sensorMarks([{ from: to - 3 * hour, to: to - 2.8 * hour }], to - 24 * hour, to);
```

- `curve.path` belongs in a box of `SENSOR_BOX` with `preserveAspectRatio="none"`. The line goes through its points and never past them. A `null` value is a gap.
- `curve.y(share)` and `curve.value(share)` are what stands at a share of the time, 0 to 1.
- `curve.stops` colors the line by its height: offsets from the bottom, for a vertical gradient.
- `curve.worst` is the moment furthest over a limit.
- `sensorMarks` counts the minutes something was on, for each of 48 slots.

## One time for several tiles

`createSensorTime()` holds the moment. Give the same one to every tile that should go back together. It calls you when somebody starts to read and when it is now again.

```ts check
import { attachSensorTile, createSensorTime, type SensorCurve } from "@rivetjs/cdk/sensor-tile";

export function readTogether(tiles: { root: HTMLElement; curve: SensorCurve }[]) {
  const time = createSensorTime();
  const controllers = tiles.map(({ root, curve }) => {
    const say = (share: number) => {
      const value = `${Math.round(curve.value(share) ?? 0)} %`;
      return { value, note: "", text: value };
    };
    return attachSensorTile(root, { time, y: curve.y, words: say, rest: () => say(1) });
  });
  return () => {
    for (const controller of controllers) controller.destroy();
    time.destroy();
  };
}
```

## Parts

| Attribute                                                               | What it is                                                                                              |
| ----------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| `data-sensor-group`                                                     | Optional. Makes room when one of its tiles has an alarm. It must not move itself                        |
| `data-sensor-tile`                                                      | The tile, with `touch-action: pan-y`                                                                    |
| `data-sensor-plot`                                                      | From the oldest moment to now. The dot fills it, draw it in one corner                                  |
| `data-sensor-line`                                                      | The drawing                                                                                             |
| `data-sensor-window` with one element in it                             | Clips a copy of the drawing up to the finger                                                            |
| `data-sensor-marks`                                                     | Or marks, one element per slot                                                                          |
| `data-sensor-dot`                                                       | Stands on the line, at the left top corner of the plot                                                  |
| `data-sensor-name`, `-value`, `-note`, `-hours`, `-extra`               | Places. They move when the tile takes another shape                                                     |
| `data-sensor-value-text`, `data-sensor-note-text`                       | On the place itself, or on an element in it: the words are written there. Without it nothing is written |
| `data-sensor-pool` > `data-sensor-water`, with `data-sensor-wave` in it | Optional. The pool cuts, the water in it rises while `isFlooded`                                        |
| `[data-sensor-input]`                                                   | Keys. Call `input()`, `key(event)` and `blur()` from its events                                         |

It writes `data-lowering` while a tile goes back, `data-reading`, `data-held` and `data-level` on the tile, `data-ahead` on marks, and `data-raised` on a tile with an alarm. Lay out both states in CSS, the change between them is moved for you with [`reshaper`](/foundations/gestures/). A surface behind the tile has to follow `--reshape-top`, `-right`, `-bottom` and `-left`.

Every part may be missing or come later. Without a plot the whole tile is the time. To draw the words yourself, leave the `-text` attributes out and take them from `onView`: it says value, note, level and the share of the time, `null` for now.

Call `refresh()` when data, words or the alarm have changed.
