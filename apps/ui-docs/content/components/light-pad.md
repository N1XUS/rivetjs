---
title: LightPad
description: "The light of one lamp: warm to cool white, a color or a gradient, ready lights and brightness."
template: reference
status: experimental
related: [components/home-plan, components/scene-button, components/color-area, components/cell-slider]
---

Use it where somebody chooses the light of a lamp. One field does all three kinds of light: warm to cool for white, one dot for a color, three dots on a line for a gradient. For the color of a thing that is not a lamp, use [ColorPicker](/components/color-picker/). For brightness alone, use [CellSlider](/components/cell-slider/).

## Usage

::example{id=light-pad-basic}

## Anatomy

```tsx
import { LightPad } from "@rivetjs/ui/light-pad";

export default () => (
  <LightPad label="Floor lamp" defaultValue={{ tone: { kind: "white", kelvin: 2700 }, brightness: 0.6 }}>
    <LightPad.Header />
    <LightPad.Modes />
    <LightPad.Field />
    <LightPad.Presets />
    <LightPad.Brightness />
  </LightPad>
);
```

Without children the pad has these five parts in this order.

## Examples

### Several lamps

::example{id=light-pad-lamps}

`modes` lists what the lamp can do. The rest is switched off and stays in its place. What you put into `LightPad.Header` stands at the end of its row.

### On the plan of a home

::example{id=light-pad-room}

The value of the pad is the value [HomePlan](/components/home-plan/) lights a room with.

### A lamp that does not answer

::example{id=light-pad-answer}

A lamp is slow and sometimes has no power. Give the pad what is true (`value`), what was asked (`asked`) and whether the last request got no answer (`isUnanswered`). `createDevice` of [`@rivetjs/cdk/device`](https://cdk.rivetjs.severyn.pro/foundations/device/) keeps all three.

## Decisions

- A scroll that starts on the brightness slider changes nothing.
- The dot stands on the color the lamp will have, not on the color of the pixel below it. A lamp cannot be dark blue: `brightness` is a slider of its own.
- Another kind of light starts from the one that is on. An amber lamp becomes a gradient with amber in the middle.
- The pad moves with the finger and shows an asked light pale until the lamp has it. After no answer it goes back to what is true and says so.
- A ready light or a color for a lamp that is off turns it on, as bright as it was before.
- `onChange` runs with every step of the finger. Send in `onChangeEnd`, or let `createDevice` keep only the newest wish.
- In white the dot drops into a ready white when it is close, with a tick in the hand.

## With other components

- [HomePlan](/components/home-plan/): The room that this light falls into.
- [SceneButton](/components/scene-button/): Several lamps at once.
- [ToggleButton](/components/toggle-button/): The other lamps of the room, in the header.

## Styling Reference

### CSS Classes

- `.light-pad` - The root.
- `.light-pad__header`, `.light-pad__label`, `.light-pad__status`, `.light-pad__retry` - Name, light and another try.
- `.light-pad__modes`, `.light-pad__mode` - The three kinds of light.
- `.light-pad__field`, `.light-pad__dot`, `.light-pad__whites`, `.light-pad__hues` - The field, its dots and its two pictures.
- `.light-pad__presets`, `.light-pad__preset`, `.light-pad__swatch` - Ready lights.
- `.light-pad__brightness` - The slider.

### CSS Variables

- `--light-pad-field-height` - Height of the field.
- `--light-pad-radius` - Corners of the field and the slider.
- `--light-pad-fill` - How strong the light is in the slider.
- `--light-pad-tone` - The light as a CSS gradient of `--light-pad-tone-1` to `-3` (written by the pad; they fade when another light is chosen).

### Data Attributes

- `[data-kind="white" | "color" | "gradient"]` - The kind of light.
- `[data-face="ok" | "asked" | "unanswered"]` - How the lamp stands.
- `[data-slot]`: `light-pad`, `light-pad-header`, `light-pad-label`, `light-pad-status`, `light-pad-retry`.

## API Reference

See the [full module API](/api/rivetjs/ui/light-pad/) for every named export and prop type. The types `LightValue`, `LightTone` and `LightPreset` come from [`@rivetjs/cdk/light-tone`](https://cdk.rivetjs.severyn.pro/foundations/light-tone/).

| Prop           | Type                                               | Default         | Description                                                        |
| -------------- | -------------------------------------------------- | --------------- | ------------------------------------------------------------------ |
| `label`        | `string`                                           | -               | Name of the lamp                                                   |
| `value`        | `LightValue \| Signal<LightValue> \| () => LightValue` | -           | The light that is on. A signal is written too                      |
| `defaultValue` | `LightValue`                                       | warm white      | The first light, when nobody holds it                              |
| `asked`        | `LightValue \| () => LightValue \| undefined`      | -               | What the lamp was asked for and has not done yet                   |
| `isUnanswered` | `boolean \| () => boolean`                         | `false`         | The lamp did not answer                                            |
| `onChange`     | `(light: LightValue) => void`                      | -               | With every step of the finger                                      |
| `onChangeEnd`  | `(light: LightValue) => void`                      | -               | The finger is up, or a key, a kind or a ready light was pressed    |
| `onRetry`      | `() => void`                                       | -               | "Try again" was pressed                                            |
| `modes`        | `("white" \| "color" \| "gradient")[]`             | all three       | What the lamp can do                                               |
| `kelvinRange`  | `[number, number]`                                 | `[2200, 6500]`  | The warmest and the coolest white                                  |
| `presets`      | `LightPreset[]`                                    | `LIGHT_PRESETS` | Ready lights of every kind                                         |
| `labels`       | `Partial<LightPadLabels>`                          | English         | Every word of the pad                                              |
| `isDisabled`   | `boolean`                                          | `false`         | Nothing can be changed                                             |

A `value` without `brightness` is a lamp that cannot be dimmed: the pad has no slider for it.

## Accessibility

- A dot is a [ColorArea](/components/color-area/) thumb: arrow keys move it, and it says its light in words ("Pale blue, 45%", "2750 K"). In white only the left and right arrows do something.
- The ready lights are a listbox. Typing finds them by name.
- When the lamp does not answer, a `role="status"` line says it with the name of the lamp.
- With reduced motion dots and words change at once.

## Related Components

- [ColorArea](/components/color-area/): The field on its own.
- [ColorPicker](/components/color-picker/): Any color, also dark ones.
- [HomePlan](/components/home-plan/): The home the lamp stands in.
