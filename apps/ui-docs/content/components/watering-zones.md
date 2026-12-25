---
title: WateringZones
description: "What the garden gets tonight: a lane for each zone on one time axis, the pump and its rests, the garden as a map."
template: reference
status: experimental
related: [components/home-plan, components/sensor-tile, components/number-stepper, components/device-tile]
---

Use it for an irrigation controller. It shows the evening before it happens: who gets water when, where long zones are split so that the ground can soak, and when a weak pump has to rest. For one valve, use a [DeviceTile](/components/device-tile/) with a timer.

## Usage

::example{id=watering-zones-evening}

## Anatomy

```tsx
import { signal } from "@rivetjs/reactivity";
import { WateringZones, type WateringZone } from "@rivetjs/ui/watering-zones";

export default () => {
  const zones = signal<readonly WateringZone[]>([
    { id: "lawn", name: "Lawn", minutes: 15 },
    { id: "beds", name: "Beds", minutes: 20, portion: 8, soak: 10 },
  ]);
  return (
    <WateringZones
      aria-label="Watering"
      zones={zones()}
      settings={{ gap: 2, season: 1 }}
      startsAt={Date.UTC(2026, 6, 24, 2)}
      timeZone="Europe/Kyiv"
      onZonesChange={(next) => zones.set(next)}
    />
  );
};
```

## Examples

### A pump that needs rest

With `settings.pump` there is a row for the pressure. The pump stops at the lower line, rests, and goes on at the upper one. When it does not come back, watering ends and the line turns red from there.

::example{id=watering-zones-pump}

### Rain comes

::example{id=watering-zones-rain}

### Only a timer

Without a pump and without a map it is zones and pauses by time.

::example{id=watering-zones-timer}

### In your language

::example{id=watering-zones-languages}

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

`at` and `since` are minutes since the start, `left` is what every zone still needs, `pressures` is what was measured. For a demo or a test, `runWatering` of [`@rivetjs/cdk/watering`](https://cdk.rivetjs.severyn.pro/foundations/watering/) plays a controller.

## Decisions

- Pull a lane sideways for more or fewer minutes. Up and down scrolls the page and changes nothing. A press opens the settings of the zone in the place of the map.
- While water runs, minutes are locked. Pauses and the lines of the pump are not: they count for what is still to come.
- Pale is planned, full is done. Red is what went wrong, together with words.
- Pauses keep a weak well alive: `gap` between zones, `portion` and `soak` within a zone, `rest` for the pump. The two lines of the pump never meet, or it would switch on and off all the time.
- Without a pressure sensor leave `pump` out. There is no row for it then, and pauses go by time alone.
- The map is drawn from the `garden` of a [HomePlan](/components/home-plan/). Its zones have the ids of yours. Water and rain move only while they are there.
- A change after the end is a new evening.

## With other components

- [NumberStepper](/components/number-stepper/): All numbers here. Its `valueLabel` says "No pause" or "All at once".
- [HomePlan](/components/home-plan/): The same plan, with the light of the lamps.

## Styling Reference

### CSS Classes

- `.watering-zones` - The component.
- `.watering-zones__stage`, `.watering-zones__map`, `.watering-zones__settings`, `.watering-zones__setting` - The garden, or the settings in its place.
- `.watering-zones__line` - The sentence.
- `.watering-zones__time`, `.watering-zones__row`, `.watering-zones__name`, `.watering-zones__lane`, `.watering-zones__value` - The lanes.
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
- `[data-slot]`: `watering-zones`.

## API Reference

See the [full module API](/api/rivetjs/ui/watering-zones/) for every named export and prop type.

| Prop                                      | Type                           | Default          | Description                                                                             |
| ----------------------------------------- | ------------------------------ | ---------------- | --------------------------------------------------------------------------------------- |
| `zones`                                   | `WateringZone[]`               | -                | In the order they get water: `{ id, name, minutes, portion?, soak?, pressure?, flow? }` |
| `settings`                                | `WateringSettings`             | -                | `{ gap, season, pump? }`. `season` is a factor, 1 for a normal one                      |
| `startsAt`                                | `number`                       | -                | When it begins or has begun, in milliseconds since 1970                                 |
| `progress`                                | `WateringProgress`             | -                | What the controller reports                                                             |
| `skip`                                    | `{ text, isRain? }`            | -                | Nothing is watered tonight, and why                                                     |
| `plan`                                    | `HomePlanShape`                | -                | A home with a `garden`. Read once. Left out, there is no map                            |
| `colors`                                  | `HomeMapColors`                | theme            | `grass`, `leaf`, `soil`, `water`, `accent`, `floor`, `walls`, `furniture`, `card`       |
| `maxMinutes`                              | `number`                       | `30`             | The most minutes of a zone                                                              |
| `onZonesChange`, `onZonesChangeEnd`       | `(zones) => void`              | -                | With every minute under a finger, and once when it is let go                            |
| `onSettingsChange`, `onSettingsChangeEnd` | `(settings) => void`           | -                | The same for pauses, season and pump                                                    |
| `onStart`, `onStop`, `onWaterAnyway`      | `() => unknown`                | -                | The button is pale until the promise is settled, and red when it fails                  |
| `timeZone`                                | `string`                       | `"UTC"`          | Where the garden is                                                                     |
| `locale`                                  | `string`                       | nearest provider | Language of numbers and times                                                           |
| `labels`                                  | `Partial<WateringZonesLabels>` | English          | Words in another language                                                               |

## Accessibility

- Every lane is a slider: arrow keys for a minute, Page Up and Page Down for five, Home for off, End for the most, Enter for its settings. Escape closes them.
- The settings are a group with the name of the zone. Opened from the map, they take the focus and give it back to the zone when they close. The button beside "Water now" and the lanes keep theirs.
- The lines of the pump are sliders in steps of 0.1 bar.
- The sentence is spoken when the pump rests, when all is done, when the evening is skipped and when something went wrong.
- Zones on the map are buttons with their names. The picture is hidden from screen readers.
- With reduced motion lanes and settings change at once.

## Related Components

- [SensorTile](/components/sensor-tile/): How wet the ground is.
- [HomePlan](/components/home-plan/): The home without its garden.
