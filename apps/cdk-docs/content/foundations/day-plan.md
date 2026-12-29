---
title: Day plan
description: "What a thermostat, a blind or a lamp is meant to do through the day: what holds now, what comes next."
template: guide
status: experimental
related: [foundations/device, foundations/day-axis]
---

A plan is a list of changes. Each one holds until the next, and the last one of the day holds until the first one of tomorrow. Hours are numbers: 17.5 is half past five. The functions read plain data and work on the server.

`ClimateDial` of [`@rivetjs/ui`](https://ui.rivetjs.severyn.pro/components/climate-dial/) draws one as a ring.

```ts
import { clockText, nextStep, plannedAt, stepAt, type DayStep } from "@rivetjs/cdk/day-plan";

const plan: DayStep[] = [
  { at: 7, value: 21, name: "for the day" },
  { at: 23, value: 18, name: "for the night" },
];

stepAt(plan, 2)?.value; // 18, still from yesterday
const next = nextStep(plan, 12);
next && `Until ${clockText(next.at)}`; // "Until 23:00"
plannedAt(plan, 20, 19, 24); // 24: set by hand at 19, holds until the next change
```

| Function                          | Behavior                                                                                        |
| --------------------------------- | ----------------------------------------------------------------------------------------------- |
| `stepAt(plan, hour)`              | The step that holds at that hour.                                                               |
| `nextStep(plan, hour)`            | The next change after it, the first one of tomorrow after the last one of today.                |
| `plannedAt(plan, hour, now, value)` | The value at that hour, when `value` was set by hand at `now`. It holds until the next change. |
| `hourOf(date)`                    | The hour of a date in the time zone of the device.                                              |
| `clockText(hour)`                 | `17.5` as `"17:30"`.                                                                            |

The steps may be in any order. An empty plan has no step: `stepAt` and `nextStep` return `undefined`, `plannedAt` returns `value`.
