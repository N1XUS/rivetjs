---
title: Watering
description: "What a watering controller will do tonight: parts, soaking, pauses and a pump that rests. Pure functions and lanes under a finger."
template: guide
status: experimental
related: [foundations/home-plan, foundations/day-axis, foundations/gestures, components/number-field]
---

The evening is worked out by pure functions, `attachWateringLanes` puts it under a finger. For a finished one, use [`WateringZones`](https://ui.rivetjs.severyn.pro/components/watering-zones/) from `@rivetjs/ui`.

## The plan

```ts check
import { planWatering, runWatering, startWatering, type WateringOptions } from "@rivetjs/cdk/watering";

const evening: WateringOptions = {
  zones: [
    { id: "lawn", name: "Lawn", minutes: 12, pressure: 1.9, flow: 5.6 },
    { id: "trees", name: "Trees", minutes: 14, portion: 5, soak: 10, pressure: 1.2, flow: 5.6 },
  ],
  settings: { gap: 1, season: 1, pump: { stopAt: 2.2, goAt: 3, rest: 5 } },
};
const plan = planWatering(evening);
export const words = `${Math.round(plan.end)} min, ${plan.litres} L, ${plan.rests} rests`;

// From where it is now: what has happened stays, the rest is worked out again.
const progress = runWatering({ ...evening, progress: startWatering(evening) }, 8);
export const rest = planWatering({ ...evening, progress }).steps;
```

- Zones run one after the other, with `gap` minutes between them. A zone with a `portion` runs in parts and soaks in between. Another zone may use that time.
- `season` is a factor for all zones. Minutes are whole, as controllers count them.
- With a `pump`, pressure falls while water runs, to the `pressure` of the zone at the most. At `stopAt` the pump rests, for at least `rest` minutes and until the pressure is at `goAt`. The space between the two keeps it from switching all the time.
- When the pressure is not back after `giveUpAfter` minutes, the state is `failed` and the plan ends.
- `runWatering` goes on for some minutes. The next event is worked out, not searched in small steps, so it gives the same in one step or in a hundred. It can play a controller in a demo.

## Attach

`attachWateringLanes(root, options)` reads these parts. All of them may be missing. Everything in the lanes is SVG with shares of the width, so the server can draw the same.

| Attribute                                         | What it is                                                             |
| ------------------------------------------------- | ---------------------------------------------------------------------- |
| `data-watering-track`                             | As wide as the time axis                                               |
| `data-watering-row="lawn"`                        | Pulled sideways for minutes. `touch-action: pan-y`                     |
| `data-watering-pieces`, `data-watering-grip`      | A group with a `<rect>` for each part, and a handle after the last one |
| `data-watering-rests`                             | A `<rect>` for each rest of the pump                                   |
| `data-watering-curve`                             | The path of the pressure, in the box of `PRESSURE_VIEW`                |
| `data-watering-line`, `data-watering-band`        | The two limits, `goAt` and `stopAt`, and what lies between             |
| `data-watering-knobs` > `data-watering-knob`      | Handles for the limits. `touch-action: none`                           |
| `data-watering-done`, `data-watering-lost`        | Clip rects: what has happened, and what went wrong                     |
| `data-watering-dot`, `data-watering-now`          | Now, on the pressure and on the axis                                   |
| `data-watering-now-label` > `data-watering-clock` | In the second one: kept inside of the axis, and the time written in it |
| `data-watering-hours`                             | A `<text>` for each time                                               |

`onMinutes(zone, minutes, isDone)` and `onPump(pump, isDone)` are called with every step under a finger and once at the end. `refresh()` reads the options again and moves there. Call it also when a part has come, gone or been made again: what is drawn moves over to a new row. A link, a button or a field of yours in a row keeps its press. Hand events of a page that was cold to `press(event)` and `key(event)`.

For the first picture `wateringPicture`, `wateringMarks`, `pressureLine`, `pressurePath`, `knobPlaces` and `wateringDot` give the same numbers. `pressureLimits(pump)` says how far each of the two limits can go.

## Water on a map

`createWaterScene(plan, stateOf)` draws sprinklers, drops and wet ground into [`attachHomeMap`](/foundations/home-plan/#a-map-of-home-and-garden). `flow` is how far they reach, `wet` how much a zone has got. It needs frames only while water runs. `rain(true)` lets it rain for some seconds.

## Accessibility

- Give every row `role="slider"` with the minutes in words. Arrow keys, Page Up, Page Down, Home and End change them, Enter calls `onOpen`.
- With reduced motion pieces are at their new places at once.
