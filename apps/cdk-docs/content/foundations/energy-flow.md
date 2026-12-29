---
title: Energy flow
description: "Where the power of a home goes: streams as plain data, and a day under a finger."
template: guide
status: experimental
related: [foundations/device-tile, foundations/sensor-tile, foundations/day-axis, foundations/gestures]
---

The picture is worked out by pure functions, `attachEnergyFlow` moves it. For a finished one, use [`EnergyFlow`](https://ui.rivetjs.severyn.pro/components/energy-flow/) from `@rivetjs/ui`.

## Streams

You say what each place does, in kilowatts. `energyFlows` says which way the power takes.

```ts check
import { energyAt, energyFlows, energyLayout, energyRibbons, type EnergyMoment } from "@rivetjs/cdk/energy-flow";

const day: EnergyMoment[] = [
  { at: 0, home: 0.4, sun: 0, battery: -0.4 },
  { at: 43_200_000, home: 0.8, sun: 5, battery: 2.8 },
  { at: 86_400_000, home: 0.4, sun: 0, battery: -0.4 },
];
const layout = energyLayout(day);
const flows = energyFlows(energyAt(day, 30_000_000));

export const ribbons = energyRibbons(flows, layout);
export const boughtForTheHome = flows.gridHome;
```

- The sun runs the home first, then fills the battery, the rest is sold. The battery helps before the grid does. A car is fed through the home.
- `energyLayout` says where the places are and how wide a kilowatt is. Places no moment speaks about are left out.
- `energyRibbons` gives every stream a path, a width and the width of its dots. A width of 0 is no stream.
- `energyDay` draws the day below: the sun as an area, what is used as a line, in parts from one moment to another.

## Attach

`attachEnergyFlow(root, { moments, from, to, now, at, words, onScrub, onView })` reads these parts. Each may be missing, or come later:

| Attribute                                       | What it is                                                           |
| ----------------------------------------------- | -------------------------------------------------------------------- |
| `data-energy-stream="sunHome"`                  | Two paths: the ribbon and the dots in it, dashes 16 apart            |
| `data-energy-place="sun"` > `data-energy-value` | A place and its number. `data-idle` while nothing goes through it    |
| `data-energy-time`, `data-energy-text`          | Words. `data-energy-store` for how full the battery is               |
| `data-energy-day`                               | What is dragged, `touch-action: pan-y`. The dot fills it             |
| `data-energy-dot`                               | On the line of the day. `energyDotPlace` is its place for the server |
| `[data-energy-input]`                           | Steps of half an hour. Call `input()` from its event                 |

Text is written only into the elements named here, so put them around your default words and not around content of somebody else. `onView({ at, isNow, moment, flows, words })` comes with every picture: draw your own from it.

`words` turns a moment into text. `goNow()` runs back to now through all the time between and takes the focus to the slider, `look(at)` runs to a moment and leaves the focus alone. What `onScrub` has just said may be sent back to `look`. Call `refresh()` when data or words have changed: the streams go over to the new values.
