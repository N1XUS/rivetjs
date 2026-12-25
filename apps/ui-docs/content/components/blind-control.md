---
title: BlindControl
description: "A window with a blind in it: pull the rail, tilt the slats, and watch the light on the floor."
template: reference
status: experimental
related: [components/light-tile, components/home-plan, components/climate-dial]
---

Use it for one blind that somebody looks at while it moves. For a blind among lamps, a [LightTile](/components/light-tile/) with `kind="blind"` is enough.

## Usage

::example{id=blind-control-basic}

## Anatomy

```tsx
import { BlindControl } from "@rivetjs/ui/blind-control";

export default () => <BlindControl label="Living room blind" defaultValue={0.4} defaultTilt={0.5} />;
```

## Examples

### A motor that says where it is

::example{id=blind-control-motor}

The grip goes where you pull it and a pale line stays there. The blind follows at the speed of the motor.

### No answer

::example{id=blind-control-lost}

This motor only says when it has arrived. The blind moves to the new `value` at `speed`, so nobody sees it jump. `stops` are the buttons.

## Decisions

- A finger moves the blind by its rail only. The window is large, and a scroll that starts on it belongs to the page. A mouse may pull anywhere.
- A drag to the side tilts the slats. They come to rest on a quarter.
- `value` is what is true. The grip stands on what was asked, and goes back when nobody answered.
- The light on the floor is calculated from the gaps between the slats, not drawn for a few positions.

## With other components

- [HomePlan](/components/home-plan/): The same blind, seen from above.
- [ClimateDial](/components/climate-dial/): The warmth the sun brings.

## Styling Reference

### CSS Classes

- `.blind-control` - The card: a wall and a floor.
- `.blind-control__window`, `.blind-control__view`, `.blind-control__slats`, `.blind-control__slat`, `.blind-control__cords`, `.blind-control__rail` - The window and its blind.
- `.blind-control__pull`, `.blind-control__line`, `.blind-control__grip` - What was asked.
- `.blind-control__floor`, `.blind-control__light` - The light on the floor.
- `.blind-control__status`, `.blind-control__retry`, `.blind-control__stops`, `.blind-control__stop` - Words and buttons.

### CSS Variables

- `--blind-control-view` - What is outside without a `view`, as a CSS image.
- `--blind-control-light`, `--blind-control-floor` - The light and what it falls on.
- `--blind-control-slat`, `--blind-control-slat-shade` - A slat that is shut and one that is open.
- `--blind-control-rail`, `--blind-control-edge`, `--blind-control-grip`, `--blind-control-pale` - The rail, thin lines, the grip and the line at what was asked.
- `--blind-control-open`, `--blind-control-tilt`, `--blind-control-asked` - 0 to 1, written by the component.

### Data Attributes

- `[data-face="ok" | "asked" | "unanswered"]` - How the motor stands.
- `.blind-control__window[data-held]` - The rail is under a finger.
- `[data-slot]`: `blind-control`, `blind-control-scene`, `blind-control-window`, `blind-control-view`, `blind-control-rail`, `blind-control-input`, `blind-control-tilt-input`, `blind-control-status`, `blind-control-retry`, `blind-control-stops`, `blind-control-stop`.

## API Reference

See the [full module API](/api/rivetjs/ui/blind-control/) for every named export and prop type.

| Prop              | Type                                       | Default            | Description                                              |
| ----------------- | ------------------------------------------ | ------------------ | -------------------------------------------------------- |
| `label`           | `string`                                   | -                  | Name of the blind                                        |
| `value`           | `number \| Signal<number> \| () => number` | -                  | How far it is open, 0 to 1. A signal is written too      |
| `defaultValue`    | `number`                                   | `1`                | The first value, when nobody holds it                    |
| `asked`           | `number \| () => number \| undefined`      | -                  | Where it was asked to go and is not yet                  |
| `isUnanswered`    | `boolean \| () => boolean`                 | `false`            | The motor did not answer                                 |
| `onChange`        | `(value: number) => void`                  | -                  | With every step of the finger                            |
| `onChangeEnd`     | `(value: number) => void`                  | -                  | The finger is up, or a key or a button was pressed       |
| `onRetry`         | `() => void`                               | -                  | "Try again" was pressed                                  |
| `tilt`            | `number \| Signal<number> \| () => number` | -                  | How far the slats are shut, 0 to 1                       |
| `defaultTilt`     | `number`                                   | `0.25`             | The first tilt, when nobody holds it                     |
| `onTiltChange`    | `(tilt: number) => void`                   | -                  | With every step of a turn                                |
| `onTiltChangeEnd` | `(tilt: number) => void`                   | -                  | The slats stand still                                    |
| `view`            | `string`                                   | the sky            | Address of a picture of what is outside                  |
| `speed`           | `number`                                   | `0.62`             | How much of the way the motor does in a second           |
| `stops`           | `BlindControlStop[]`                       | Open, Half, Closed | Buttons: `{ name, value }`. `[]` for none                |
| `labels`          | `Partial<BlindControlLabels>`              | English            | Every word                                               |
| `isDisabled`      | `boolean`                                  | `false`            | Nothing can be changed                                   |

## Accessibility

- Two sliders: the blind, and its slats. Up and down arrows move the blind by a tenth, left and right arrows tilt the slats by a quarter. Home closes, End opens.
- The blind says "40% open", "Open" or "Closed", and that nobody answered. A `role="status"` line says the last one too.
- With reduced motion blind and slats go to their place at once.

## Related Components

- [LightTile](/components/light-tile/): A blind as a tile.
- [SceneButton](/components/scene-button/): Several blinds and lamps with one press.
