---
title: Day axis
description: "Hour marks for a chart of a day, and times in words, on the clocks of a given place."
template: guide
status: experimental
related: [foundations/sensor-tile, foundations/energy-flow, foundations/relative-time]
---

A home has a time zone, and so has everything that happened in it. These functions take it as an argument, so the server and every browser say the same.

```ts check
import { HOUR, hourMarks, hourText, timeText } from "@rivetjs/cdk/day-axis";

const now = Date.UTC(2026, 11, 24, 13, 10);

export const marks = hourMarks(now - 24 * HOUR, now, { timeZone: "Europe/Kyiv" }).map(({ at, share }) => ({
  left: `${share * 100}%`,
  text: hourText(at, "en-US", "Europe/Kyiv"),
}));
export const time = timeText(now, "uk-UA", "Europe/Kyiv");
```

| Function                               | Returns                                                                                                     |
| -------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| `hourMarks(from, to, options)`         | Full hours between two moments as `{ at, share, hour }`. `every` (6) picks those that can be divided by it. |
| `timeText(at, locale, timeZone)`       | `"15:10"` or `"3:10 PM"`, as the language writes it.                                                        |
| `clockText(at, now, locale, timeZone)` | `"15:10"` today, `"Yesterday 23:10"`, `"Tue 23:10"` before that.                                            |
| `hourText(at, locale, timeZone)`       | Only the hour, for an axis: `"06"` or `"6 AM"`.                                                             |

`timeZone` is `"UTC"` when it is left out. On the day clocks are changed the marks are where the clocks show the hour, so one of the gaps is an hour shorter or longer.
