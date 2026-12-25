---
title: SensorTile
description: "A sensor and its last day on a small tile. A finger goes back in time, an alarm brings the tile forward."
template: reference
status: experimental
related: [components/device-tile, components/energy-flow, components/scrub-chart, components/home-plan]
---

Use it for things a home measures: warmth, humidity, air, a door, water on the floor. The tile says what is now and what was worst today. For one large chart with exact values, use [ScrubChart](/components/scrub-chart/).

## Usage

::example{id=sensor-tile-basic}

## Anatomy

```tsx
import { SensorTile } from "@rivetjs/ui/sensor-tile";

const now = Date.UTC(2026, 11, 24, 13, 10);
const hour = 3_600_000;

export default () => (
  <SensorTile.Group aria-label="Sensors" now={now} timeZone="Europe/Kyiv">
    <SensorTile name="Bedroom" history={(at) => 20 + Math.sin(at / (4 * hour))} comfort={[19, 22]} />
    <SensorTile name="Front door" events={[{ from: now - 2 * hour, to: now - 1.9 * hour }]} />
  </SensorTile.Group>
);
```

## Examples

### Group

::example{id=sensor-tile-group}

All tiles of a group share one time. What was the bathroom like when the door stood open? Drag to the mark of the door and look.

### On and off

::example{id=sensor-tile-onoff}

`events` instead of `history`: from when to when something was on. An event without `to` still is.

### Alarm without an answer

::example{id=sensor-tile-alarm}

### With other parts of a home

::example{id=home-devices}

## Decisions

- The line has the color of its height: a limit is seen where it was crossed. The band behind it is the comfortable range.
- A mark of an on and off sensor is as tall as the time it was on in that half hour.
- The tile never decides that an alarm is over. You set `alarm`, then `isOver` when the danger has passed, then take it away.
- `onAlarmAction` may return a promise. Until it is settled the tile says it was asked, and if it fails, that nobody answered.
- In a group the tile with an alarm takes the first row and the others become rows. Up to four tiles the group keeps its height.
- Reading by keys lasts until Escape or until the focus leaves. There is no time limit.
- Times are those of `timeZone`, the place of the home, not of the person who looks. Server and browser say the same.
- Time runs from left to right in every language.

## With other components

- [DeviceTile](/components/device-tile/): What can be switched.
- [EnergyFlow](/components/energy-flow/): Where the power goes.

## Styling Reference

### CSS Classes

- `.sensor-tile-group` - Two columns.
- `.sensor-tile` - The tile.
- `.sensor-tile__name`, `.sensor-tile__value`, `.sensor-tile__note` - The words.
- `.sensor-tile__plot`, `.sensor-tile__band`, `.sensor-tile__line`, `.sensor-tile__marks`, `.sensor-tile__dot`, `.sensor-tile__hours` - The day.
- `.sensor-tile__pool`, `.sensor-tile__water`, `.sensor-tile__action` - The alarm.

### CSS Variables

- `--sensor-tile-surface` - The tile.
- `--sensor-tile-line` - The line where all is well.
- `--sensor-tile-band` - The comfortable range.
- `--sensor-tile-water` - The color water is mixed from.

### Data Attributes

- `[data-alarm="on" | "over"]` - An alarm, and one that has passed.
- `[data-raised]` - The tile is in front.
- `[data-reading]`, `[data-held]` - Somebody looks at an earlier moment, and holds it.
- `[data-level="warning" | "danger"]` - Which limit the value has crossed. On the note: the worst moment.
- `[data-slot]`: `sensor-tile`, `sensor-tile-group`.

## API Reference

See the [full module API](/api/rivetjs/ui/sensor-tile/) for every named export and prop type.

### SensorTile

| Prop            | Type                                           | Default              | Description                                                               |
| --------------- | ---------------------------------------------- | -------------------- | ------------------------------------------------------------------------- |
| `name`          | `string`                                       | -                    | Where or what it is                                                       |
| `history`       | `SensorPoint[] \| (at) => number \| undefined` | -                    | Values in the order of time. A point with `null` begins a silence         |
| `events`        | `{ from, to? }[]`                              | -                    | Instead of `history`: when it was on                                      |
| `value`         | `number \| boolean`                            | end of the history   | What it says now                                                          |
| `now`           | `number`                                       | of the group         | The moment the tile ends at, in milliseconds since 1970                   |
| `span`          | `number`                                       | 24 hours             | How far it goes back, in milliseconds                                     |
| `timeZone`      | `string`                                       | `"UTC"`              | Where the home is                                                         |
| `range`         | `[low, high]`                                  | what the values need | Lowest and highest value of the picture                                   |
| `comfort`       | `[low, high]`                                  | -                    | The pale band                                                             |
| `limits`        | `{ value, side, level, text? }[]`              | -                    | From where on it is a `"warning"` or a `"danger"`, `"above"` or `"below"` |
| `formatOptions` | `Intl.NumberFormatOptions`                     | one decimal          | How a number is written                                                   |
| `valueText`     | `(value) => string`                            | -                    | Your own words for a value                                                |
| `note`          | `string`                                       | worst or last moment | Under the value, at rest                                                  |
| `alarm`         | `SensorAlarm`                                  | -                    | `title`, `text`, `kind`, `action`, `isAsked`, `isUnanswered`, `isOver`    |
| `onAlarmAction` | `() => unknown`                                | -                    | The button of the alarm                                                   |
| `onScrub`       | `(at: number \| null) => void`                 | -                    | The moment somebody reads on this tile                                    |
| `locale`        | `string`                                       | nearest provider     | Language of numbers and times                                             |
| `labels`        | `Partial<SensorTileLabels>`                    | English              | Words in another language                                                 |

### SensorTile.Group

| Prop       | Type      | Default  | Description                 |
| ---------- | --------- | -------- | --------------------------- |
| `now`      | `number`  | -        | The moment all tiles end at |
| `span`     | `number`  | 24 hours | How far they go back        |
| `timeZone` | `string`  | `"UTC"`  | Where the home is           |
| `children` | `Content` | -        | `SensorTile`s               |

## Accessibility

- Every tile has a slider in steps of a 48th of its time, half an hour for a day: arrow keys, Home, End. It says value, time and limit: "71 %, 7:40 AM, humid".
- An alarm is an `alert`: name, title and text are read when it comes and when it changes.
- Colors are never alone. A limit has words, the band shows it too.
- With reduced motion tiles, water and time change at once.

## Related Components

- [ScrubChart](/components/scrub-chart/): One large chart to read.
- [DeviceTile](/components/device-tile/): Devices next to the sensors.
