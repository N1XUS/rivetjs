---
title: SensorTile
description: "A sensor and its last day on a small tile. A finger goes back in time, an alarm brings the tile forward."
template: reference
status: experimental
related: [components/device-tile, components/energy-flow, components/scrub-chart, components/home-plan]
---

Use it for things a home measures: warmth, humidity, air, a door, water on the floor. The tile says what is now and what was worst today. For one large chart with exact values, use [ScrubChart](/components/scrub-chart/).

## Usage

```tsx
import { SensorTile } from "@rivetjs/ui/sensor-tile";
```

::example{id=sensor-tile-basic}

## Anatomy

```tsx
<SensorTile.Group aria-label="Sensors" now={Date.UTC(2026, 11, 24, 13, 10)}>
  <SensorTile name="Bedroom" history={(at) => 20 + Math.sin(at / 9e6)}>
    {() => (
      <>
        <SensorTile.Plot />
        <SensorTile.Hours />
        <SensorTile.Water />
        <SensorTile.Name />
        <SensorTile.Value />
        <SensorTile.Note />
        <SensorTile.Extra />
        <SensorTile.Action />
      </>
    )}
  </SensorTile>
</SensorTile.Group>
```

Without a function as child the tile draws these parts itself, except `Extra`. Plain children stand over them, under `Action`: usually an `Extra`.

The parts stand at fixed places on the tile. Leave one out, draw it anew or move it with a class; the order in the markup only says what lies over what.

## Examples

### Group

::example{id=sensor-tile-group}

All tiles of a group share one time, and `onScrub` of the group says which. What was the bathroom like when the door stood open? Drag to the mark of the door and look.

### On and off

::example{id=sensor-tile-onoff}

`events` instead of `history`: from when to when something was on. An event without `to` still is.

### Limits

::example{id=sensor-tile-limits}

### Another span

::example{id=sensor-tile-span}

### Languages

::example{id=sensor-tile-languages}

### Alarm without an answer

::example{id=sensor-tile-alarm}

### Custom Value

::example{id=sensor-tile-custom-value}

`defaultChildren()` is our number. It keeps following the finger, whatever stands beside it. Words of your own read `text()`, `note()` and `at()`.

### Custom Action

::example{id=sensor-tile-custom-action}

### Custom Layout

::example{id=sensor-tile-custom-layout}

`useSensorTile` gives a component of yours the moment that is shown. Without a `Plot` the whole tile is the time.

### With other parts of a home

::example{id=home-devices}

## Customization

### Tailwind CSS

::example{id=sensor-tile-custom-styles}

### Global CSS

```css
@layer components {
  .sensor-tile {
    --sensor-tile-line: var(--success);
    min-height: 220px;
  }

  .sensor-tile__value {
    font-weight: 500;
  }
}
```

The variables are set on each tile: give them to `.sensor-tile`, not to the group.

## Decisions

- The line has the color of its height: a limit is seen where it was crossed. The band behind it is the comfortable range.
- A mark of an on and off sensor is as tall as the time it was on in that half hour.
- The tile never decides that an alarm is over. You set `alarm`, then `isOver` when the danger has passed, then take it away.
- `onAlarmAction` may return a promise. Until it is settled the tile says it was asked, and if it fails, that nobody answered.
- In a group the tile with an alarm takes the first row and the others become rows. Up to four tiles the group keeps its height.
- Reading by keys lasts until Escape or until the focus leaves. There is no time limit.
- In a row there is no room for an `Extra`: it is hidden until the alarm is over.
- Times are those of `timeZone`, the place of the home, not of the person who looks. Server and browser say the same.
- Time runs from left to right in every language.

## Styling Reference

### CSS Classes

- `.sensor-tile-group` - Two columns.
- `.sensor-tile` - The tile.
- `.sensor-tile__name`, `.sensor-tile__value`, `.sensor-tile__note` - The words.
- `.sensor-tile__text` - Our words beside yours.
- `.sensor-tile__extra` - A piece of yours.
- `.sensor-tile__plot`, `.sensor-tile__band`, `.sensor-tile__line`, `.sensor-tile__marks`, `.sensor-tile__dot`, `.sensor-tile__hours` - The day.
- `.sensor-tile__pool`, `.sensor-tile__water`, `.sensor-tile__action` - The alarm.

### CSS Variables

- `--sensor-tile-surface` - The tile.
- `--sensor-tile-line` - The line where all is well.
- `--sensor-tile-band` - The comfortable range.
- `--sensor-tile-water` - The color water is mixed from.
- `--sensor-tile-quiet` - The name and the note.

### Data Attributes

- `[data-alarm="on" | "over"]` - An alarm, and one that has passed.
- `[data-raised]` - The tile is in front.
- `[data-reading]`, `[data-held]` - Somebody looks at an earlier moment, and holds it.
- `[data-level="warning" | "danger"]` - Which limit the value has crossed. On the note: the worst moment.
- `[data-slot]`: `sensor-tile`, `sensor-tile-group`, `sensor-tile-name`, `sensor-tile-value`, `sensor-tile-note`, `sensor-tile-extra`, `sensor-tile-plot`, `sensor-tile-hours`, `sensor-tile-water`, `sensor-tile-action`.

## API Reference

See the [full module API](/api/rivetjs/ui/sensor-tile/) for every named export and prop type.

### SensorTile

| Prop            | Type                                           | Default                         | Description                                                               |
| --------------- | ---------------------------------------------- | ------------------------------- | ------------------------------------------------------------------------- |
| `name`          | `string`                                       | -                               | Where or what it is                                                       |
| `history`       | `SensorPoint[] \| (at) => number \| undefined` | -                               | Values in the order of time. A point with `null` begins a silence         |
| `events`        | `{ from, to? }[]`                              | -                               | Instead of `history`: when it was on                                      |
| `value`         | `number \| boolean`                            | end of the history              | What it says now                                                          |
| `now`           | `number`                                       | of the group, or the last point | The moment the tile ends at, in milliseconds since 1970                   |
| `span`          | `number`                                       | 24 hours                        | How far it goes back, in milliseconds                                     |
| `timeZone`      | `string`                                       | `"UTC"`                         | Where the home is                                                         |
| `range`         | `[low, high]`                                  | what the values need            | Lowest and highest value of the picture                                   |
| `comfort`       | `[low, high]`                                  | -                               | The pale band                                                             |
| `limits`        | `{ value, side, level, text? }[]`              | -                               | From where on it is a `"warning"` or a `"danger"`, `"above"` or `"below"` |
| `formatOptions` | `Intl.NumberFormatOptions`                     | one decimal                     | How a number is written                                                   |
| `valueText`     | `(value) => string`                            | -                               | Your own words for a value                                                |
| `note`          | `string`                                       | worst or last moment            | Under the value, at rest                                                  |
| `alarm`         | `SensorAlarm`                                  | -                               | `title`, `text`, `kind`, `action`, `isAsked`, `isUnanswered`, `isOver`    |
| `onAlarmAction` | `() => unknown`                                | -                               | The button of the alarm                                                   |
| `onScrub`       | `(at: number \| null) => void`                 | -                               | The moment somebody reads on this tile                                    |
| `locale`        | `string`                                       | nearest provider                | Language of numbers and times                                             |
| `labels`        | `Partial<SensorTileLabels>`                    | English                         | Words in another language                                                 |
| `children`      | `Content \| (tile) => …`                       | -                               | Pieces of yours over ours. A function draws the tile itself               |

### SensorTile.Group

| Prop       | Type                           | Default  | Description                                   |
| ---------- | ------------------------------ | -------- | --------------------------------------------- |
| `now`      | `number`                       | -        | The moment all tiles end at                   |
| `span`     | `number`                       | 24 hours | How far they go back                          |
| `timeZone` | `string`                       | `"UTC"`  | Where the home is                             |
| `onScrub`  | `(at: number \| null) => void` | -        | The moment somebody reads on any of the tiles |
| `children` | `Content`                      | -        | `SensorTile`s                                 |

### Parts

Each takes `class`, `style`, `ref` and the attributes of its element. `children` is `Content` or a function of the state.

| Part                | `children`                                          | Default                                      |
| ------------------- | --------------------------------------------------- | -------------------------------------------- |
| `SensorTile.Name`   | What is seen. The spoken name stays                 | The `name`                                   |
| `SensorTile.Value`  | Smaller in a row: write sizes in `em`               | The value in words, or the title of an alarm |
| `SensorTile.Note`   | One line                                            | The worst moment, or the one somebody reads  |
| `SensorTile.Extra`  | A piece of yours. Place it with `class`             | -                                            |
| `SensorTile.Plot`   | Your drawing, from the oldest moment to now         | The line or the marks, and the dot           |
| `SensorTile.Hours`  | What stands under it                                | The hours                                    |
| `SensorTile.Water`  | None: it rises while the alarm is of kind `"water"` | -                                            |
| `SensorTile.Action` | What is on the button                               | The `action` of the alarm, then "Try again"  |

The function in `Action` gets `text()`, `isAsked()`, `isUnanswered()`, `act()` and `defaultChildren()`.

### useSensorTile

For a component of yours in the tile. A function as child gets the same.

| State               | Type                                 | Description                                                    |
| ------------------- | ------------------------------------ | -------------------------------------------------------------- |
| `value()`           | `number \| boolean \| undefined`     | What was measured at the moment that is shown                  |
| `text()`            | `string`                             | What `Value` says                                              |
| `note()`            | `string`                             | What `Note` says                                               |
| `level()`           | `"warning" \| "danger" \| undefined` | The limit the value has crossed                                |
| `at()`              | `number`                             | The moment, in milliseconds since 1970                         |
| `isReading()`       | `boolean`                            | It is an earlier one                                           |
| `alarm()`           | `SensorAlarm \| undefined`           | The alarm                                                      |
| `isAsked()`         | `boolean`                            | Its action was asked and has not answered yet                  |
| `isUnanswered()`    | `boolean`                            | It did not answer. `act()` asks again                          |
| `act()`             | `void`                               | As a press on the button                                       |
| `defaultChildren()` | `Content`                            | In `Value`, `Note`, `Plot`, `Hours`: ours. Else the whole tile |

### SensorTileLabels

| Label                  | Default                |
| ---------------------- | ---------------------- |
| `worst(value, time)`   | "85 % at 7:22 AM"      |
| `fine`                 | "Fine all day"         |
| `on`                   | "On"                   |
| `off`                  | "Off"                  |
| `last(time)`           | "Last at 2:20 PM"      |
| `never`                | "Nothing all day"      |
| `unknown`              | "No data"              |
| `history(name)`        | "Bedroom, history"     |
| `reading(value, time)` | "71 %, 7:40 AM"        |
| `asked`                | "Asked, no answer yet" |
| `unanswered`           | "No answer"            |
| `retry`                | "Try again"            |

## Accessibility

- Every tile has a slider in steps of a 48th of its time, half an hour for a day: arrow keys, Home, End. It says value, time and limit: "71 %, 7:40 AM, humid".
- An alarm is an `alert`: name, title and text are read when it comes and when it changes.
- Colors are never alone. A limit has words, the band shows it too.
- With reduced motion tiles, water and time change at once.

## Related Components

- [DeviceTile](/components/device-tile/): What can be switched.
- [EnergyFlow](/components/energy-flow/): Where the power goes.
- [HomePlan](/components/home-plan/): Where the sensors are.
- [ScrubChart](/components/scrub-chart/): One large chart to read.
