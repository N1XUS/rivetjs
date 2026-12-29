---
title: RulerSlider
description: "A ruler to flick under a needle. It glides, stops on a mark, and its number turns with it."
template: reference
status: experimental
related: [components/slider, components/number-stepper, components/animated-number, components/scrub-chart]
---

Use it for one number out of many that people know roughly before they start: a weight, minutes, an amount. A flick gets near, a slow drag gets it exact, and nobody has to hit a small thumb. For a rough setting such as a volume, use [Slider](/components/slider/). For a handful of values, use [NumberStepper](/components/number-stepper/).

## Usage

```tsx
import { RulerSlider } from "@rivetjs/ui/ruler-slider";
```

::example{id=ruler-slider-weight}

## Anatomy

```tsx
import { RulerSlider } from "@rivetjs/ui/ruler-slider";

export default () => (
  <RulerSlider aria-label="Weight" min={40} max={120} step={0.5} labelEvery={10} unit="kg" defaultValue={72.5} name="weight">
    <RulerSlider.Value>
      <RulerSlider.Number />
      <RulerSlider.Unit />
    </RulerSlider.Value>
    <RulerSlider.Scale />
  </RulerSlider>
);
```

Without children it is drawn like this. `Number` and `Scale` have none of their own: the script writes in them.

## Examples

### Disabled

::example{id=ruler-slider-disabled}

### Number Elsewhere

::example{id=ruler-slider-own-number}

### Goal and Range

::example{id=ruler-slider-marks}

`marks` puts places on the ruler, with `to` a range. They are only seen. Say it in `valueText` if it matters.

### Custom Layout

::example{id=ruler-slider-custom-layout}

`useRulerSlider()` gives your own parts the value and `set`, which moves the ruler.

### Splitting a Bill

::example{id=ruler-slider-tip}

`size="sm"` fits into a card. `onChange` runs with every mark that passes the needle, so other numbers can follow while the ruler moves. Save in `onChangeEnd`: it runs once, when the ruler has stopped.

### Timer

::example{id=ruler-slider-timer}

`formatValue` turns the number into any text, and `valueText` into words for a screen reader. When something else changes the value, the ruler moves there.

## Customization

### Tailwind CSS

::example{id=ruler-slider-custom-styles}

### Global CSS

```css
@layer components {
  .ruler-slider {
    --ruler-slider-gap: 12px;
    --ruler-slider-needle: var(--color-rose-500);
  }

  .ruler-slider__number {
    font-weight: 400;
  }
}
```

The ruler sets its variables on itself, so a value on a parent does not reach it.

## Decisions

- Marks are 20 px apart. With `--ruler-slider-gap` they come closer: 8 to 10 px for many small steps. Set `labelEvery` so that the labels keep about 80 px.
- Long marks are on round numbers. A ruler from 3 has its first long mark at 5.
- A tap on a mark goes there. A tap on a gliding ruler stops it.
- The number turns with the ruler wherever it stands in the root, also when it comes later.
- Each mark that passes the needle ticks on a phone. `isSilent` turns it off.
- The range may be long. A ruler with a hundred thousand marks costs the page as much as one with a hundred.

## Styling Reference

### CSS Classes

- `.ruler-slider` - The root. Sizes: `--sm`, `--md`.
- `.ruler-slider__value`, `.ruler-slider__number`, `.ruler-slider__unit` - The number above the ruler.
- `.ruler-slider__scale` - What the finger moves.
- `.ruler-slider__marks` - The marks: `--minor`, `--major`.
- `.ruler-slider__label` - A number on the ruler.
- `.ruler-slider__needle` - The line in the middle.
- `.ruler-slider__mark` - One of your `marks`.

### CSS Variables

- `--ruler-slider-gap` - From one mark to the next.
- `--ruler-slider-line` - Width of a mark.
- `--ruler-slider-minor-height`, `--ruler-slider-major-height` - Height of the marks.
- `--ruler-slider-mark`, `--ruler-slider-mark-major`, `--ruler-slider-needle` - Colours.
- `--ruler-slider-number-size` - Font size of the number.

### Data Attributes

- `[data-active]` - While the ruler moves.
- `[data-disabled="true"]` - Disabled.
- `[data-range]` on a mark - It has a `to`.
- `[data-slot]`: `ruler-slider`, `ruler-slider-value`, `ruler-slider-number`, `ruler-slider-unit`, `ruler-slider-scale`, `ruler-slider-mark`, `ruler-slider-needle`, `ruler-slider-input`.

## API Reference

See the [full module API](/api/rivetjs/ui/ruler-slider/) for every named export and prop type.

### RulerSlider

| Prop           | Type                                       | Default    | Description                                                |
| -------------- | ------------------------------------------ | ---------- | ---------------------------------------------------------- |
| `value`        | `number \| Signal<number> \| () => number` | -          | The value. A signal is written too                         |
| `defaultValue` | `number`                                   | `min`      | The first value, when nobody holds it                      |
| `onChange`     | `(value: number) => void`                  | -          | With every mark that passes the needle                     |
| `onChangeEnd`  | `(value: number) => void`                  | -          | The ruler has stopped                                      |
| `min`, `max`   | `number`                                   | `0`, `100` | The ends                                                   |
| `step`         | `number`                                   | `1`        | From one mark to the next                                  |
| `labelEvery`   | `number`                                   | `5`        | Every how many marks one is long and has a label           |
| `formatValue`  | `(value: number) => string`                | -          | The number above. By default as many decimals as `step`    |
| `formatLabel`  | `(value: number) => string`                | -          | The labels on the ruler                                    |
| `valueText`    | `(value: number) => string`                | -          | For screen readers. By default the number and the unit     |
| `unit`         | `string`                                   | -          | Beside the number                                          |
| `showValue`    | `boolean`                                  | `true`     | The number above the ruler, in the layout without children |
| `marks`        | `RulerSliderMark[]`                        | -          | Places on the ruler, see below                             |
| `children`     | `Content`                                  | -          | Your own layout from the parts                             |
| `name`         | `string`                                   | -          | Name in a form                                             |
| `size`         | `"sm" \| "md"`                             | `"md"`     | Marks and number                                           |
| `isDisabled`   | `boolean`                                  | `false`    | Cannot be moved                                            |
| `isSilent`     | `boolean`                                  | `false`    | No ticks in the hand                                       |

The other props go to the root `div`.

### RulerSlider.Value, .Number, .Unit, .Scale

`Value` is the line with the number and keeps its middle while the number gets longer. `Unit` shows `unit`, or its children. They take the props of a `div` or a `span`.

### RulerSliderMark

| Field      | Type      | Default | Description                     |
| ---------- | --------- | ------- | ------------------------------- |
| `at`       | `number`  | -       | A value, also between two marks |
| `to`       | `number`  | -       | Makes it a range                |
| `children` | `Content` | -       | In the middle of it             |
| `class`    | `string`  | -       | Additional CSS classes          |

### useRulerSlider

| Member         | Type      | Description                                                  |
| -------------- | --------- | ------------------------------------------------------------ |
| `value()`      | `number`  | The value                                                    |
| `text()`       | `string`  | As the number shows it                                       |
| `isDisabled()` | `boolean` | Cannot be moved                                              |
| `set(value)`   | `void`    | Moves the ruler there and calls `onChange` and `onChangeEnd` |

For your own markup, use [`attachRulerSlider`](site:cdk/foundations/ruler-slider/).

## Accessibility

- Under the ruler is a native range input. It brings the role, the keys, the form value and the gestures of screen readers.
- Arrow keys go one step, with Shift a larger one, like Page Up and Page Down, Home and End to the ends.
- Give it a name with `aria-label` or `aria-labelledby`.
- With reduced motion the ruler follows the finger and jumps to the mark, and the digits change without turning.
- Right to left: the ruler starts on the right.

## Related Components

- [Slider](/components/slider/): Rough values and ranges.
- [NumberStepper](/components/number-stepper/): A few steps up or down.
- [NumberField](/components/number-field/): When people want to type.
- [AnimatedNumber](/components/animated-number/): For numbers that follow from the value. The number of the ruler itself needs nothing.
