---
title: RulerSlider
description: "A ruler to flick under a needle. It glides, stops on a mark, and its number turns with it."
template: reference
status: experimental
related: [components/slider, components/number-stepper, components/animated-number, components/scrub-chart]
---

Use it for one number out of many that people know roughly before they start: a weight, minutes, an amount. A flick gets near, a slow drag gets it exact, and nobody has to hit a small thumb. For a rough setting such as a volume, use [Slider](/components/slider/). For a handful of values, use [NumberStepper](/components/number-stepper/).

## Usage

::example{id=ruler-slider-weight}

## Anatomy

```tsx
import { RulerSlider } from "@rivetjs/ui/ruler-slider";

export default () => <RulerSlider aria-label="Weight" min={40} max={120} step={0.5} labelEvery={10} unit="kg" defaultValue={72.5} name="weight" />;
```

## Examples

### Splitting a bill

::example{id=ruler-slider-tip}

`size="sm"` fits into a card. `onChange` runs with every mark that passes the needle, so other numbers can follow while the ruler moves. Save in `onChangeEnd`: it runs once, when the ruler has stopped.

### Timer

::example{id=ruler-slider-timer}

`formatValue` turns the number into any text, and `valueText` into words for a screen reader. When something else changes the value, the ruler moves there.

## Decisions

- Marks are 20 px apart. With `--ruler-slider-gap` they come closer: 8 to 10 px for many small steps. Set `labelEvery` so that the labels keep about 80 px.
- Long marks are on round numbers. A ruler from 3 has its first long mark at 5.
- A tap on a mark goes there. A tap on a gliding ruler stops it.
- The range may be long. A ruler with a hundred thousand marks costs the page as much as one with a hundred.

## With other components

- [AnimatedNumber](/components/animated-number/): For numbers that follow from the value. The number of the ruler itself is geared to the finger and needs nothing.
- [Button](/components/button/): Presets that set the value.

## Styling Reference

### CSS Classes

- `.ruler-slider` - The root. Sizes: `--sm`, `--md`.
- `.ruler-slider__value`, `.ruler-slider__number`, `.ruler-slider__unit` - The number above the ruler.
- `.ruler-slider__scale` - What the finger moves.
- `.ruler-slider__marks` - The marks: `--minor`, `--major`.
- `.ruler-slider__label` - A number on the ruler.
- `.ruler-slider__needle` - The line in the middle.

### CSS Variables

- `--ruler-slider-gap` - From one mark to the next.
- `--ruler-slider-line` - Width of a mark.
- `--ruler-slider-minor-height`, `--ruler-slider-major-height` - Height of the marks.
- `--ruler-slider-mark`, `--ruler-slider-mark-major`, `--ruler-slider-needle` - Colours.
- `--ruler-slider-number-size` - Font size of the number.

### Data Attributes

- `[data-active]` - While the ruler moves.
- `[data-disabled="true"]` - Disabled.
- `[data-slot]`: `ruler-slider`, `ruler-slider-value`, `ruler-slider-number`, `ruler-slider-unit`, `ruler-slider-scale`, `ruler-slider-needle`, `ruler-slider-input`.

## API Reference

See the [full module API](/api/rivetjs/ui/ruler-slider/) for every named export and prop type.

| Prop           | Type                                       | Default    | Description                                             |
| -------------- | ------------------------------------------ | ---------- | ------------------------------------------------------- |
| `value`        | `number \| Signal<number> \| () => number` | -          | The value. A signal is written too                      |
| `defaultValue` | `number`                                   | `min`      | The first value, when nobody holds it                   |
| `onChange`     | `(value: number) => void`                  | -          | With every mark that passes the needle                  |
| `onChangeEnd`  | `(value: number) => void`                  | -          | The ruler has stopped                                   |
| `min`, `max`   | `number`                                   | `0`, `100` | The ends                                                |
| `step`         | `number`                                   | `1`        | From one mark to the next                               |
| `labelEvery`   | `number`                                   | `5`        | Every how many marks one is long and has a label        |
| `formatValue`  | `(value: number) => string`                | -          | The number above. By default as many decimals as `step` |
| `formatLabel`  | `(value: number) => string`                | -          | The labels on the ruler                                 |
| `valueText`    | `(value: number) => string`                | -          | For screen readers. By default the number and the unit  |
| `unit`         | `string`                                   | -          | Beside the number                                       |
| `showValue`    | `boolean`                                  | `true`     | The number above the ruler                              |
| `name`         | `string`                                   | -          | Name in a form                                          |
| `size`         | `"sm" \| "md"`                             | `"md"`     | Marks and number                                        |
| `isDisabled`   | `boolean`                                  | `false`    | Cannot be moved                                         |
| `isSilent`     | `boolean`                                  | `false`    | No ticks in the hand                                    |

The other props go to the root `div`. For your own markup, use [`attachRulerSlider`](https://cdk.rivetjs.severyn.pro/foundations/ruler-slider/).

## Accessibility

- Under the ruler is a native range input. It brings the role, the keys, the form value and the gestures of screen readers.
- Arrow keys go one step, Page Up and Page Down a larger one, Home and End to the ends.
- Give it a name with `aria-label` or `aria-labelledby`.
- With reduced motion the ruler follows the finger and jumps to the mark, and the digits change without turning.
- Right to left: the ruler starts on the right.

## Related Components

- [Slider](/components/slider/): Rough values and ranges.
- [NumberStepper](/components/number-stepper/): A few steps up or down.
- [NumberField](/components/number-field/): When people want to type.
