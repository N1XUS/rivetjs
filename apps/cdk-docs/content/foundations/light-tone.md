---
title: Light tone
description: "The light of a lamp as data: kelvin, a color or a gradient, and how it looks on a screen."
template: guide
status: experimental
related: [foundations/device, foundations/home-plan]
---

A color on a screen says how a pixel looks. A lamp needs something else: a white has kelvin, a color has no black in it, and how bright it is stands apart. `@rivetjs/cdk/light-tone` holds these types and turns them into CSS and back.

## Values

```ts
import type { LightTone, LightValue } from "@rivetjs/cdk/light-tone";

const warm: LightTone = { kind: "white", kelvin: 2700 };
const amber: LightTone = { kind: "color", color: "hsb(36, 85%, 100%)" };
const sunset: LightTone = { kind: "gradient", colors: ["hsb(335, 70%, 100%)", "hsb(7, 80%, 100%)", "hsb(40, 85%, 100%)"] };

/** 0 is off, 1 is full. Without `brightness` the lamp cannot be dimmed. */
const light: LightValue = { tone: warm, brightness: 0.6 };
```

All of it is plain data: it can come from a server and go back to one.

## Showing it

```tsx check
import { toneCss, type LightTone } from "@rivetjs/cdk/light-tone";

export const Swatch = (props: { tone: LightTone }) => <span style={{ background: toneCss(props.tone) }} />;
```

| Function                       | Result                                                                                                  |
| ------------------------------ | ------------------------------------------------------------------------------------------------------- |
| `toneCss(tone, to?)`           | A CSS gradient, one color for a white or a color. `to` is the direction, `"right"` by default.          |
| `toneRgb(tone)`                | One or three colors as numbers, as the lamp shows them.                                                 |
| `kelvinRgb(kelvin)`            | A white as numbers.                                                                                     |
| `colorAlong(colors, share)`    | The color at a place of a gradient.                                                                     |
| `hexOf(rgb)`, `rgbOf(color)`   | Numbers to hex and back. `rgbOf` reads hex, `rgb()`, `hsl()` and `hsb()`.                                |

## Changing it

| Function                          | Result                                                                                                     |
| --------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| `toneAs(kind, from, range?)`      | The other kind of light, starting from the one that is on: amber becomes a gradient with amber in the middle. |
| `kelvinShare(kelvin, range?)`     | Where a white stands between the warmest and the coolest, 0 to 1. Even steps on this scale look even.       |
| `kelvinAt(share, range?)`         | The way back.                                                                                              |
| `lightColor(hue, saturation)`     | A color for a lamp. `hueOf(color)` is the way back.                                                        |
| `isSameTone(a, b)`                | The same tone.                                                                                             |
| `isSameLight(a, b)`               | Two lamps look the same. 2700 K and 2703 K do, and off is off, whatever the color was.                     |

`LIGHT_PRESETS` has fourteen ready lights with names, `KELVIN_RANGE` is `[2200, 6500]`.
