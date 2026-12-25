---
title: LightTile
description: "A lamp or a blind on a tile: tap for on and off, drag to dim. The tile is filled with its light."
template: reference
status: experimental
related: [components/cell-slider, components/light-pad, components/home-plan, components/device-tile]
---

Use it for a lamp that can be dimmed, or a blind among lamps. It is a [CellSlider](/components/cell-slider/) with a tap for on and off, an icon and words for the ends. For a device that is only on or off, use [DeviceTile](/components/device-tile/). For the color of a lamp, use [LightPad](/components/light-pad/).

## Usage

::example{id=light-tile-basic}

## Anatomy

```tsx
import { LightTile } from "@rivetjs/ui/light-tile";

export default () => <LightTile label="Floor lamp" defaultValue={0.6} />;
```

## Examples

### Slow lamps

::example{id=light-tile-answer}

The fill is pale where a lamp was asked to go, and full where it is. A lamp without power goes back to what is true and says "No answer". A tap on it asks once more.

## Decisions

- A tap turns the lamp off, and on again as bright as it was. When nothing is known of before, it goes to `onValue`.
- A drag starts where the light is, not where the finger is: touching a tile never makes the light jump.
- A scroll that starts on a tile changes nothing.
- Released close to zero, the lamp is off.
- `tone` is the light of the lamp as [plain data](https://cdk.rivetjs.severyn.pro/foundations/light-tone/), the same as in `LightPad` and `HomePlan`.

## With other components

- [HomePlan](/components/home-plan/): The room these lamps light.
- [LightPad](/components/light-pad/): White, a color or a gradient for one of them.

## Styling Reference

### CSS Classes

- `.light-tile` - The root, together with `.cell-slider`.

All parts are those of [CellSlider](/components/cell-slider/#styling-reference).

### CSS Variables

- `--light-tile-a`, `--light-tile-b`, `--light-tile-c` - The light, from left to right (written by the tile).
- `--light-tile-toward`, `--light-tile-share` - What it is mixed with, so the words on it can be read.

### Data Attributes

- `[data-kind="lamp" | "blind"]` - What it is.
- `[data-face="ok" | "asked" | "unanswered"]` - How the lamp stands.
- `[data-slot]`: the ones of `CellSlider`.

## API Reference

See the [full module API](/api/rivetjs/ui/light-tile/) for every named export and prop type.

| Prop           | Type                                       | Default           | Description                                                   |
| -------------- | ------------------------------------------ | ----------------- | ------------------------------------------------------------- |
| `label`        | `Content`                                  | -                 | Name of the lamp                                              |
| `kind`         | `"lamp" \| "blind"`                        | `"lamp"`          | A blind has a cool fill and says "Open" and "Closed"          |
| `icon`         | `Content`                                  | a bulb or a blind | Above the name                                                |
| `tone`         | `LightTone`                                | warm white        | The light of the lamp: the tile is filled with it             |
| `shape`        | `"square" \| "row"`                        | `"square"`        | A tile, or a row of a list                                    |
| `value`        | `number \| Signal<number> \| () => number` | -                 | How bright it is, 0 to 1. A signal is written too             |
| `defaultValue` | `number`                                   | `0`               | The first value, when nobody holds it                         |
| `asked`        | `number \| () => number \| undefined`      | -                 | What it was asked for and has not done yet                    |
| `isUnanswered` | `boolean \| () => boolean`                 | `false`           | It did not answer                                             |
| `onChange`     | `(value: number) => void`                  | -                 | With every step of the finger                                 |
| `onChangeEnd`  | `(value: number) => void`                  | -                 | The finger is up, or a key was pressed                        |
| `onRetry`      | `() => void`                               | -                 | A tap after no answer                                         |
| `onValue`      | `number`                                   | `0.7`, blind `1`  | Where a tap turns it on when nothing is known of before       |
| `step`         | `number`                                   | `0.01`            | The value stops on these                                      |
| `keyStep`      | `number`                                   | `0.05`            | How far an arrow key goes                                     |
| `labels`       | `Partial<LightTileLabels>`                 | English           | `off`, `closed`, `open`, `level`, `unanswered`                |

## Accessibility

- One slider with the name of the lamp. Enter and Space turn it on and off, arrow keys dim it.
- It says "Off", "60%", "Closed" or "No answer" as its value.
- With reduced motion the fill goes to its place at once.

## Related Components

- [CellSlider](/components/cell-slider/): The slider below it.
- [SceneButton](/components/scene-button/): Several lamps with one press.
