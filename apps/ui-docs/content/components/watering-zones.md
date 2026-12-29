---
title: WateringZones
description: "What the garden gets tonight: a lane for each zone on one time axis, the pump and its rests, the garden as a map."
template: reference
status: experimental
related: [components/home-plan, components/sensor-tile, components/number-stepper, components/device-tile]
---

Use it for an irrigation controller. It shows the evening before it happens: who gets water when, where long zones are split so that the ground can soak, and when a weak pump has to rest. For one valve, use a [DeviceTile](/components/device-tile/) with a timer.

## Usage

```tsx
import { WateringZones } from "@rivetjs/ui/watering-zones";
```

::example{id=watering-zones-basic}

## Anatomy

```tsx
<WateringZones zones={zones()} settings={{ gap: 2, season: 1 }} startsAt={Date.UTC(2026, 6, 24, 2)}>
  <WateringZones.Stage>
    <WateringZones.Map>{(zone) => <WateringZones.MapZone zone={zone()} />}</WateringZones.Map>
    <WateringZones.Settings>
      <WateringZones.Setting label="Only when dry" />
    </WateringZones.Settings>
  </WateringZones.Stage>
  <WateringZones.Sentence />
  <WateringZones.Timeline>
    <WateringZones.Zones>
      {(zone) => (
        <WateringZones.Zone zone={zone()}>
          <WateringZones.ZoneName />
          <WateringZones.ZoneLane />
          <WateringZones.ZoneValue />
        </WateringZones.Zone>
      )}
    </WateringZones.Zones>
    <WateringZones.Pump>
      <WateringZones.PumpName />
    </WateringZones.Pump>
    <WateringZones.Axis />
  </WateringZones.Timeline>
  <WateringZones.Actions>
    <WateringZones.StartButton />
    <WateringZones.SettingsButton />
  </WateringZones.Actions>
</WateringZones>
```

Without children all of them are drawn, `Map` when there is a `plan` and `Pump` when the settings have one. So is each part without children of its own.

Each of `zones`:

| Field      | Type     | Description                                                      |
| ---------- | -------- | ---------------------------------------------------------------- |
| `id`       | `string` | The same as in the `garden` of the `plan`                        |
| `name`     | `string` | What is written, and the name of its lane                        |
| `minutes`  | `number` | In a normal season. `0` is off                                   |
| `portion`  | `number` | The longest it runs at once. Left out: all at once               |
| `soak`     | `number` | Minutes the ground soaks between two portions, 10 by default     |
| `pressure` | `number` | What the pump settles at while it runs, in bar. Only with a pump |
| `flow`     | `number` | Liters a minute. With it the sentences say how much water it was |

## Examples

### Controlled

::example{id=watering-zones-controlled}

`onZonesChange` and `onSettingsChange` come with every minute under a finger, the ones with `End` once, when there is something to save.

### Only a timer

Without a pump and without a map it is zones and pauses by time.

::example{id=watering-zones-timer}

### A pump that needs rest

With `settings.pump` there is a row for the pressure. The pump stops at the lower line, rests, and goes on at the upper one. When it does not come back, watering ends and the line turns red from there.

::example{id=watering-zones-pump}

### Rain comes

::example{id=watering-zones-rain}

### When the controller does not answer

::example{id=watering-zones-unanswered}

### Other units

::example{id=watering-zones-units}

`formatPressure` is asked for two texts: `"full"` with the unit, and `"short"` for the handles.

### In your language

::example{id=watering-zones-languages}

### Custom Zone

::example{id=watering-zones-custom-zone}

`actions` stand beside the lane. A lane is a slider for a screen reader, and buttons inside of one are not found. A function gets the state of the zone, and a component in it can call `useWateringZone`.

### Custom Settings

::example{id=watering-zones-custom-settings}

`defaultChildren()` is ours for this page. `change` and `adjust` of the same state change a zone and the evening.

### Custom Layout

::example{id=watering-zones-custom-layout}

`useWateringZones` gives a component of yours the evening: what is planned, what runs, and `start`, `stop`, `open`, `close`.

### An evening

::example{id=watering-zones-evening}

### With the robots of the garden

::example{id=home-garden}

## Customization

### Tailwind CSS

::example{id=watering-zones-custom-styles}

### Global CSS

```css
@layer components {
  .watering-zones {
    --watering-zones-water: var(--success);
    --watering-zones-lane: 40px;
  }

  .watering-zones__line {
    font-weight: 500;
  }
}
```

The variables are set on the component itself: give them to `.watering-zones`, not to something around it.

## Progress

Your controller says what happens, through `progress`. Without it nothing has begun, and the lanes are a plan. The rest of the evening is always worked out from where it is now, so an early rest of the pump moves everything after it.

| `state`   | What it means                                                 |
| --------- | ------------------------------------------------------------- |
| `water`   | `zone` gets water                                             |
| `pause`   | Between two zones, or while all of them soak                  |
| `rest`    | The pump rests, `zone` goes on after it                       |
| `stopped` | Somebody stopped it. `onStart` goes on                        |
| `failed`  | The pressure did not come back. `since` is where it went away |
| `done`    | All zones have their water                                    |

`at` and `since` are minutes since the start, `left` is what every zone still needs, `pressures` is what was measured. For a demo or a test, `runWatering` of [`@rivetjs/cdk/watering`](site:cdk/foundations/watering/) plays a controller.

## Decisions

- Pull a lane sideways for more or fewer minutes. Up and down scrolls the page and changes nothing. A press opens the settings of the zone in the place of the map.
- While water runs, minutes are locked. Pauses and the lines of the pump are not: they count for what is still to come.
- Pale is planned, full is done. Red is what went wrong, together with words.
- Pauses keep a weak well alive: `gap` between zones, `portion` and `soak` within a zone, `rest` for the pump. The two lines of the pump never meet, or it would switch on and off all the time.
- Without a pressure sensor leave `pump` out. There is no row for it then, and pauses go by time alone.
- The map is drawn from the `garden` of a [HomePlan](/components/home-plan/). Its zones have the ids of yours. Water and rain move only while they are there.
- A change after the end is a new evening.
- A button that would do nothing is left out: "Water now" needs `onStart`, "Stop" needs `onStop`, "Water anyway" needs `onWaterAnyway`.
- The rows of `Timeline` share one grid. Keep them in the order zones, pump, axis.
- `Zones` keeps a lane as long as its zone is there, whatever changes in it.

## Styling Reference

### CSS Classes

- `.watering-zones` - The component.
- `.watering-zones__stage`, `.watering-zones__map`, `.watering-zones__settings`, `.watering-zones__setting`, `.watering-zones__setting-label` - The garden, or the settings in its place.
- `.watering-zones__line` - The sentence.
- `.watering-zones__time`, `.watering-zones__row`, `.watering-zones__name`, `.watering-zones__lane`, `.watering-zones__value`, `.watering-zones__zone-actions` - The lanes.
- `.watering-zones__outline`, `.watering-zones__planned`, `.watering-zones__done`, `.watering-zones__grip`, `.watering-zones__rests` - Water in a lane, its handle, and the rests of the pump behind all lanes.
- `.watering-zones__pump`, `.watering-zones__pressure`, `.watering-zones__band`, `.watering-zones__limit`, `.watering-zones__knob`, `.watering-zones__dot` - The pump.
- `.watering-zones__coming`, `.watering-zones__past`, `.watering-zones__lost` - The pressure that comes, that was, and that did not come back.
- `.watering-zones__axis`, `.watering-zones__now` - The times.
- `.watering-zones__actions`, `.watering-zones__go`, `.watering-zones__gear` - The buttons.
- `.home-map`, `.home-map__part`, `.home-map__part-name` - The map and its buttons.

### CSS Variables

- `--watering-zones-water` - Color of water. What is planned is mixed from it.
- `--watering-zones-lane` - Height of a lane: 30px, 44px for fingers.
- `--home-plan-grass`, `--home-plan-leaf`, `--home-plan-soil`, `--home-plan-water`, `--home-plan-accent` - Colors of the garden. Those of the home are the same as in HomePlan. Everything else is worked out from them.

### Data Attributes

- `[data-locked]` - Water runs, or the evening is skipped.
- `[data-skipped]` - Nothing is watered tonight.
- `[data-live]` - On the time axis once there is `progress`.
- `[data-held]` - A lane or a line under a finger.
- `[data-bad]` - What went wrong.
- `[data-state]` - `asked` or `unanswered` on the button.
- `[data-slot]`: `watering-zones`, and `watering-zones-` with `stage`, `map`, `map-zone`, `settings`, `setting`, `sentence`, `timeline`, `zone`, `zone-name`, `zone-lane`, `zone-value`, `zone-actions`, `pump`, `pump-name`, `axis`, `actions`, `start-button`, `settings-button`.

## API Reference

See the [full module API](/api/rivetjs/ui/watering-zones/) for every named export and prop type.

### WateringZones

| Prop                                      | Type                                 | Default                    | Description                                                                                                                                                                                                                                     |
| ----------------------------------------- | ------------------------------------ | -------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `zones`                                   | `WateringZone[]`                     | -                          | In the order they get water: `{ id, name, minutes, portion?, soak?, pressure?, flow? }`                                                                                                                                                         |
| `settings`                                | `WateringSettings`                   | -                          | `{ gap, season, pump? }`. `season` is a factor, 1 for a normal one                                                                                                                                                                              |
| `startsAt`                                | `number`                             | -                          | When it begins or has begun, in milliseconds since 1970                                                                                                                                                                                         |
| `progress`                                | `WateringProgress`                   | -                          | What the controller reports                                                                                                                                                                                                                     |
| `skip`                                    | `{ text, isRain? }`                  | -                          | Nothing is watered tonight, and why                                                                                                                                                                                                             |
| `plan`                                    | `HomePlanShape`                      | -                          | A home with a `garden`. Read once. Left out, there is no map                                                                                                                                                                                    |
| `colors`                                  | `HomeMapColors`                      | theme                      | `grass`, `leaf`, `soil`, `water`, `accent`, `floor`, `walls`, `furniture`, `card`. One value for both themes; `grass`, `leaf`, `soil` and `water` as plain colors: with a `var()` the first picture has the default until the canvas takes over |
| `maxMinutes`                              | `number`                             | `30`                       | The most minutes of a zone                                                                                                                                                                                                                      |
| `limits`                                  | `{ season?, gap?, rest?, soak? }`    | 0.1 to 2, pauses to 60 min | How far the steppers go, each `[min, max]`                                                                                                                                                                                                      |
| `formatPressure`                          | `(bar, "full" \| "short") => string` | "2.2 bar", "2.2"           | How a pressure is written                                                                                                                                                                                                                       |
| `formatVolume`                            | `(litres) => string`                 | "60 L"                     | How much water                                                                                                                                                                                                                                  |
| `onZonesChange`, `onZonesChangeEnd`       | `(zones) => void`                    | -                          | With every minute under a finger, and once when it is let go                                                                                                                                                                                    |
| `onSettingsChange`, `onSettingsChangeEnd` | `(settings) => void`                 | -                          | The same for pauses, season and pump                                                                                                                                                                                                            |
| `onStart`, `onStop`, `onWaterAnyway`      | `() => unknown`                      | -                          | The button is pale until the promise is settled, and red when it fails                                                                                                                                                                          |
| `timeZone`                                | `string`                             | `"UTC"`                    | Where the garden is                                                                                                                                                                                                                             |
| `locale`                                  | `string`                             | nearest provider           | Language of numbers and times                                                                                                                                                                                                                   |
| `labels`                                  | `Partial<WateringZonesLabels>`       | English                    | Words in another language                                                                                                                                                                                                                       |
| `children`                                | `Content \| (watering) => …`         | all parts                  | The parts, in your order, with pieces of yours                                                                                                                                                                                                  |

### Parts

Each takes `class`, `style`, `ref` and the attributes of its element. `children` is `Content` or a function of the state in the last column.

| Part                           | `children`                                             | Default                               | State               |
| ------------------------------ | ------------------------------------------------------ | ------------------------------------- | ------------------- |
| `WateringZones.Stage`          | What lies in one place                                 | `Map` and `Settings`                  | the evening         |
| `WateringZones.Map`            | `(zone) => Content` for each zone of the garden        | A `MapZone`                           | -                   |
| `WateringZones.MapZone`        | The name on the map. Takes `zone`                      | The name                              | the map zone        |
| `WateringZones.Settings`       | `Setting`s, as direct children                         | Season and pauses, or those of a zone | the settings        |
| `WateringZones.Setting`        | The control. Takes `label`                             | -                                     | -                   |
| `WateringZones.Sentence`       | What stands there. What has to be heard is said anyway | The sentence                          | the evening         |
| `WateringZones.Timeline`       | `Zones`, `Pump` and `Axis`                             | All of them                           | the evening         |
| `WateringZones.Zones`          | `(zone) => Content` for each of `zones`                | A `Zone`                              | -                   |
| `WateringZones.Zone`           | One part for each column. Takes `zone` and `actions`   | `ZoneName`, `ZoneLane`, `ZoneValue`   | the zone            |
| `WateringZones.ZoneName`       | What is seen. The spoken name stays                    | The name                              | the zone            |
| `WateringZones.ZoneLane`       | None: the lines are moved by the finger                | -                                     | -                   |
| `WateringZones.ZoneValue`      | What stands at the end                                 | Its minutes, or "Off"                 | the zone            |
| `WateringZones.Pump`           | What stands before the pressure                        | `PumpName`                            | the evening         |
| `WateringZones.PumpName`       | Words                                                  | "Pump" and its pressure               | the evening         |
| `WateringZones.Axis`           | None: the times move                                   | -                                     | -                   |
| `WateringZones.Actions`        | Buttons                                                | `StartButton`, `SettingsButton`       | the evening         |
| `WateringZones.StartButton`    | What is on the button                                  | An icon and what a press does         | the start button    |
| `WateringZones.SettingsButton` | What is on the button                                  | An icon                               | the settings button |

Every state has `defaultChildren()`, which is ours.

### useWateringZones

For a component of yours anywhere in it. A function as child gets the same.

| State                                                                   | Type                                                                                        | Description                                                                 |
| ----------------------------------------------------------------------- | ------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------- |
| `zones()`, `settings()`                                                 | as given                                                                                    | The evening                                                                 |
| `plan()`                                                                | `WateringPlan`                                                                              | What will happen, with what has: `steps`, `end`, `needs`, `litres`, `rests` |
| `state()`                                                               | `"planned" \| "skipped" \| "water" \| "pause" \| "rest" \| "stopped" \| "failed" \| "done"` | Where it is                                                                 |
| `isRunning()`, `isLocked()`                                             | `boolean`                                                                                   | Water runs or pauses. Minutes cannot be changed                             |
| `sentence()`                                                            | `string`                                                                                    | What `Sentence` says                                                        |
| `asked()`                                                               | `"start" \| "stop" \| undefined`                                                            | What the controller has not answered yet                                    |
| `isUnanswered()`                                                        | `boolean`                                                                                   | It did not                                                                  |
| `start()`, `stop()`, `waterAnyway()`                                    | `void`                                                                                      | As the button                                                               |
| `isOpen()`, `openZone()`                                                | `boolean`, `WateringZone \| undefined`                                                      | The settings, and whose                                                     |
| `open(id?)`, `close()`                                                  | `void`                                                                                      | The settings of a zone, or those of all                                     |
| `change(id, to, isDone?)`                                               | `void`                                                                                      | Changes a zone                                                              |
| `adjust(to, isDone?)`                                                   | `void`                                                                                      | Changes season, pauses or the pump                                          |
| `formatMinutes()`, `formatVolume()`, `formatPressure()`, `formatTime()` | `string`                                                                                    | As written here. A time is in minutes since the start                       |

### useWateringZone

For a component of yours in a `Zone`, also in its `actions`.

| State                                     | Type               | Description                                                       |
| ----------------------------------------- | ------------------ | ----------------------------------------------------------------- |
| `zone()`                                  | `WateringZone`     | As given                                                          |
| `minutes()`, `text()`                     | `number`, `string` | Tonight, with the season: "12 min", "Off"                         |
| `isRunning()`, `isChosen()`, `isLocked()` | `boolean`          | It gets water. It is under a finger or open. It cannot be changed |
| `open()`                                  | `void`             | Opens its settings                                                |
| `setMinutes(minutes)`                     | `void`             | Before the season                                                 |

The function in `MapZone` gets `zone()`, `name()`, `minutes()`, `text()`, `isRunning()`, `isChosen()` and `open()`. In `Settings`: `page()` (`"all"`, `"zone"` or nothing yet), `zone()`, `settings()`, `isLocked()`, `change(to)`, `adjust(to)` and `close()`. In `StartButton`: `text()`, `isRunning()`, `isAsked()`, `isUnanswered()` and `press()`. In `SettingsButton`: `isOpen()` and `toggle()`.

### WateringZonesLabels

| Label                                | Default                                                |
| ------------------------------------ | ------------------------------------------------------ |
| `off`                                | "Off"                                                  |
| `pump`                               | "Pump"                                                 |
| `goAt`, `stopAt`                     | "Goes on at", "Stops at"                               |
| `minutes(zone)`                      | "Lawn, minutes"                                        |
| `season`                             | "Season"                                               |
| `gap`, `noGap`                       | "Between zones", "No pause"                            |
| `rest`                               | "Pump rests"                                           |
| `portion`, `allAtOnce`               | "At a time", "All at once"                             |
| `soak`                               | "Then soaks"                                           |
| `start`, `stop`, `goOn`              | "Water now", "Stop", "Go on"                           |
| `again`                              | "Try again"                                            |
| `anyway`                             | "Water anyway"                                         |
| `settings`, `garden`                 | "Season, pauses and pump", "Show the garden"           |
| `allOff`                             | "All zones are off"                                    |
| `tonight(from, to, rests)`           | "10:00 PM to 11:12 PM, pump rests once"                |
| `lines(stopAt, goAt)`                | "Stops at 2.2 bar, goes on at 3.0 bar"                 |
| `zone(name, minutes, litres, parts)` | "Beds: 20 min, 60 L, in 3 parts"                       |
| `zoneOff(name)`                      | "Beds is off"                                          |
| `watering(name, left, end)`          | "Lawn, 7 min left. Done at 5:41 AM"                    |
| `pausing(next)`, `soaking(next)`     | "Pause, then Beds", "Soaking, then Beds"               |
| `resting(pressure, goAt)`            | "Pump rests at 2.4 bar, goes on at 3.0 bar"            |
| `back(left)`                         | "Pump is back, goes on in 2 min"                       |
| `stopped(after, left)`               | "Stopped after 12 min, 23 min to go"                   |
| `done(at, litres)`                   | "Done at 5:41 AM, 190 L"                               |
| `failed(pressure, after)`            | "Pump still at 2.3 bar after 15 min, watering stopped" |
| `unanswered`                         | "The controller did not answer"                        |

## Accessibility

- Every lane is a slider: arrow keys for a minute, Shift with an arrow, Page Up and Page Down for five, Home for off, End for the most, Enter for its settings. Escape closes them.
- The settings are a group with the name of the zone. Opened from the map, they take the focus and give it back to the zone when they close. The button beside "Water now" and the lanes keep theirs.
- The lines of the pump are sliders in steps of 0.1 bar.
- The sentence is spoken when the pump rests, when all is done, when the evening is skipped and when something went wrong.
- Zones on the map are buttons with their names. The picture is hidden from screen readers.
- With reduced motion lanes and settings change at once.

## Related Components

- [SensorTile](/components/sensor-tile/): How wet the ground is.
- [HomePlan](/components/home-plan/): The same plan, with the light of the lamps.
- [NumberStepper](/components/number-stepper/): The numbers of the settings.
- [DeviceTile](/components/device-tile/): One valve with a timer.
- [RoverMap](/components/rover-map/): The same garden, with robots.
