---
title: BlindControl
description: "A window with a blind in it: pull the rail, tilt the slats, and watch the light on the floor."
template: reference
status: experimental
related: [components/light-tile, components/home-plan, components/climate-dial]
---

Use it for one blind that somebody looks at while it moves. For a blind among lamps, a [LightTile](/components/light-tile/) with `kind="blind"` is enough. The gestures for your own window: [`@rivetjs/cdk/blind-control`](site:cdk/foundations/blind-control/).

## Usage

```tsx
import { BlindControl } from "@rivetjs/ui/blind-control";
```

::example{id=blind-control-basic}

## Anatomy

```tsx
import { BlindControl } from "@rivetjs/ui/blind-control";

export default () => (
  <BlindControl label="Living room blind" view="/garden.jpg">
    <BlindControl.Scene>
      <BlindControl.View />
    </BlindControl.Scene>
    <BlindControl.Status>
      <BlindControl.RetryButton />
    </BlindControl.Status>
    <BlindControl.Stops>
      <BlindControl.Stop value={1} />
      <BlindControl.Stop value={0.5} />
      <BlindControl.Stop value={0} />
    </BlindControl.Stops>
  </BlindControl>
);
```

Without children this is what it draws, with the words of the blind in `Status`; `View` only with a `view`, `RetryButton` only with an `onRetry`.

## Examples

### States

::example{id=blind-control-states}

### Disabled

::example{id=blind-control-disabled}

### Controlled

::example{id=blind-control-controlled}

`onChange` and `onTiltChange` come with every step of a finger, `onChangeEnd` and `onTiltChangeEnd` when it is done.

### Languages

::example{id=blind-control-languages}

### Custom Stops

::example{id=blind-control-custom-stops}

For other places and names only, `stops` is enough: `stops={[{ name: "Shade", value: 0.3 }]}`.

### Custom View

::example{id=blind-control-custom-view}

For a picture, `view` is enough:

::example{id=blind-control-view}

### Custom Layout

::example{id=blind-control-custom-layout}

### A Motor That Says Where It Is

::example{id=blind-control-motor}

The grip goes where you pull it and a pale line stays there. The blind follows at the speed of the motor.

### No Answer

::example{id=blind-control-lost}

This motor only says when it has arrived. The blind moves to the new `value` at `speed`, so nobody sees it jump.

## Customization

### Tailwind CSS

::example{id=blind-control-custom-styles}

### Global CSS

```css
@layer components {
  .blind-control {
    --blind-control-slat: #d9a066;
    --blind-control-slat-shade: #a9713c;
  }

  .blind-control__stop {
    border-radius: 8px;
  }
}
```

The window is 232 px high, and the way of the rail goes with it: change its width, not its height.

## Decisions

- A finger moves the blind by its rail only. The window is large, and a scroll that starts on it belongs to the page. A mouse may pull anywhere.
- A drag to the side tilts the slats. They come to rest on a quarter.
- `value` is what is true. The grip stands on what was asked, and goes back when nobody answered.
- A `Stop` that is no entry of `stops` says its place: "30% open".
- Buttons of yours on the window keep their presses. A `View` takes none, the blind in front of it does.
- The light on the floor is calculated from the gaps between the slats, not drawn for a few positions.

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

| Prop              | Type                                       | Default            | Description                                                  |
| ----------------- | ------------------------------------------ | ------------------ | ------------------------------------------------------------ |
| `label`           | `string`                                   | -                  | Name of the blind                                            |
| `value`           | `number \| Signal<number> \| () => number` | -                  | How far it is open, 0 to 1. A signal is written too          |
| `defaultValue`    | `number`                                   | `1`                | The first value, when nobody holds it                        |
| `asked`           | `number \| () => number \| undefined`      | -                  | Where it was asked to go and is not yet                      |
| `isUnanswered`    | `boolean \| () => boolean`                 | `false`            | The motor did not answer                                     |
| `onChange`        | `(value: number) => void`                  | -                  | With every step of the finger                                |
| `onChangeEnd`     | `(value: number) => void`                  | -                  | The finger is up, or a key or a button was pressed           |
| `onRetry`         | `() => void`                               | -                  | "Try again" was pressed                                      |
| `tilt`            | `number \| Signal<number> \| () => number` | -                  | How far the slats are shut, 0 to 1                           |
| `defaultTilt`     | `number`                                   | `0.25`             | The first tilt, when nobody holds it                         |
| `onTiltChange`    | `(tilt: number) => void`                   | -                  | With every step of a turn                                    |
| `onTiltChangeEnd` | `(tilt: number) => void`                   | -                  | The slats stand still                                        |
| `view`            | `string`                                   | the sky            | Address of a picture of what is outside                      |
| `speed`           | `number`                                   | `0.62`             | How much of the way the motor does in a second               |
| `stops`           | `BlindStop[]`                              | Open, Half, Closed | Buttons: `{ name, value }`. `[]` for none                    |
| `locale`          | `string`                                   | nearest provider   | Language of the numbers                                      |
| `labels`          | `Partial<BlindControlLabels>`              | English            | Every word                                                   |
| `isDisabled`      | `boolean`                                  | `false`            | Nothing can be changed                                       |
| `children`        | `Content \| (blind) => …`                  | all parts          | The layout. A function gets the state of `useBlindControl()` |

The other props go to the root `div`.

### Parts

Each takes `class`, `style`, `ref` and the attributes of its element. A handler of yours runs before ours, and `event.preventDefault()` in it keeps ours from running.

| Part                       | `children`                                                                                  | Default                                    |
| -------------------------- | ------------------------------------------------------------------------------------------- | ------------------------------------------ |
| `BlindControl.Scene`       | What is seen through the window: `Content`, or a function of the state                      | `View` when there is a `view`              |
| `BlindControl.View`        | A video, a canvas, a `<picture>`: it fills the window                                       | The picture at `view`                      |
| `BlindControl.Status`      | `Content`, or a function of the state                                                       | The words, `RetryButton` with an `onRetry` |
| `BlindControl.RetryButton` | `Content`. There only while nobody answered                                                 | "Try again"                                |
| `BlindControl.Stops`       | `Stop`s and buttons of yours, or a function of the state                                    | A `Stop` for each of `stops`               |
| `BlindControl.Stop`        | `Content`, or a function of `{ value, isSelected, choose, defaultChildren }`. Needs `value` | Its name in `stops`, or its place in words |

### useBlindControl

For a component of yours inside.

| State or action                | Type                  | Description                                       |
| ------------------------------ | --------------------- | ------------------------------------------------- |
| `value()`                      | `number`              | How far it is open, 0 to 1. What is true          |
| `wanted()`                     | `number`              | Where it goes: what was asked, or `value`         |
| `tilt()`                       | `number`              | How far the slats are shut, 0 to 1                |
| `text()`                       | `string`              | "40% open", "Going up"                            |
| `asked()`                      | `number \| undefined` | What has no answer yet                            |
| `isUnanswered()`, `isHeld()`   | `boolean`             | Nobody answered. Somebody pulls it                |
| `set(value)`, `setTilt(value)` |                       | As if it was pulled there. Nothing while disabled |
| `retry()`                      |                       | As "Try again"                                    |

### Labels

| Label                    | Default                                                  |
| ------------------------ | -------------------------------------------------------- |
| `open`, `half`, `closed` | "Open", "Half", "Closed". The three buttons say them too |
| `level(percent)`         | "40% open"                                               |
| `opening`, `closing`     | "Going up", "Coming down"                                |
| `slats`                  | "Slats", after the name of the blind                     |
| `unanswered`, `retry`    | "No answer", "Try again"                                 |

## Accessibility

- Two sliders: the blind, and its slats. Up and down arrows move the blind by a tenth, left and right arrows tilt the slats by a quarter. Home closes, End opens.
- The blind says "40% open", "Open" or "Closed", and that nobody answered. A `role="status"` line says the last one too.
- With reduced motion blind and slats go to their place at once.

## Related Components

- [LightTile](/components/light-tile/): A blind as a tile among lamps.
- [HomePlan](/components/home-plan/): The same blind, seen from above.
- [ClimateDial](/components/climate-dial/): The warmth the sun brings.
- [SceneButton](/components/scene-button/): Several blinds and lamps with one press.
