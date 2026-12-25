---
title: RadialDial
description: "A round dial you turn by its handle. It runs on after a flick, then settles on a mark."
template: reference
status: experimental
related: [components/ruler-slider, components/slider, components/number-stepper, components/animated-number]
---

Use it for one value that people turn to rather than type: a timer, a temperature, a strength. It is large, it can be used without looking, and marks grow under the finger. For a long range, or where a card has no room for a circle, use [RulerSlider](/components/ruler-slider/). For a rough setting, use [Slider](/components/slider/).

## Usage

::example{id=radial-dial-timer}

## Anatomy

```tsx
import { RadialDial } from "@rivetjs/ui/radial-dial";

export default () => <RadialDial aria-label="Timer" max={60} defaultValue={25} unit="minutes" name="minutes" />;
```

## Examples

### A colour that follows the value

::example{id=radial-dial-heat}

`color` takes a colour or a function of the value. The handle and the marks up to it change with every step.

### With modes in the middle of a card

::example{id=radial-dial-oven}

When something else changes the value, the dial turns there. `children` go below the unit.

### Two small dials in a form

::example{id=radial-dial-coffee}

`size="sm"` is 208 px. `name` puts the value in the form.

## Decisions

- Clockwise is more, on right to left pages too: a dial has no reading direction.
- A tap on the scale goes there. The ring turns, the middle does not: a finger that starts there scrolls the page. It also stops a dial that is still turning.
- Up to 75 marks stand on the scale. With more steps than that, one mark stands for 2, 5 or 10 of them; `stepsPerMark` sets it yourself. The dial still stops on every step.
- `onChange` runs with every step that passes. Save in `onChangeEnd`: it runs once, when the dial has stopped.
- The number keeps its places. A decimal that comes and goes is always there, small.

## With other components

- [AnimatedNumber](/components/animated-number/): For numbers that follow from the value.
- [Segment](/components/segment/): Modes with a value of their own.
- [Button](/components/button/): Presets, and the button that starts the timer.

## Styling Reference

### CSS Classes

- `.radial-dial` - The root. Sizes: `--sm`, `--md`.
- `.radial-dial__wheel` - What the finger turns.
- `.radial-dial__scale`, `.radial-dial__mark`, `.radial-dial__label` - The scale.
- `.radial-dial__disc`, `.radial-dial__handle` - The disc and its handle.
- `.radial-dial__middle` - Where a finger scrolls the page.
- `.radial-dial__readout`, `.radial-dial__number`, `.radial-dial__small` - The number and its decimals.
- `.radial-dial__below`, `.radial-dial__unit` - The unit and what is under it.

### CSS Variables

- `--radial-dial-size` - Width and height. Everything in the dial scales with it.
- `--radial-dial-color` - The handle and the marks up to it (written by `color`).
- `--radial-dial-mark` - The marks after the handle.
- `--radial-dial-disc` - The disc.

### Data Attributes

- `[data-active]` - While the dial turns.
- `[data-held]` - Under a finger.
- `[data-disabled="true"]` - Disabled.
- `[data-slot]`: `radial-dial`, `radial-dial-wheel`, `radial-dial-number`, `radial-dial-unit`, `radial-dial-input`.

## API Reference

See the [full module API](/api/rivetjs/ui/radial-dial/) for every named export and prop type.

| Prop           | Type                                       | Default   | Description                                               |
| -------------- | ------------------------------------------ | --------- | --------------------------------------------------------- |
| `value`        | `number \| Signal<number> \| () => number` | -         | The value. A signal is written too                        |
| `defaultValue` | `number`                                   | `min`     | The first value, when nobody holds it                     |
| `onChange`     | `(value: number) => void`                  | -         | With every step that passes                               |
| `onChangeEnd`  | `(value: number) => void`                  | -         | The dial has stopped                                      |
| `min`, `max`   | `number`                                   | `0`, `60` | The ends of the scale                                     |
| `step`         | `number`                                   | `1`       | The dial stops on these                                   |
| `stepsPerMark` | `number`                                   | -         | Steps from one mark to the next. By default 75 marks fit  |
| `labelEvery`   | `number`                                   | `10`      | Every how many marks one is long and has a label          |
| `formatValue`  | `(value: number) => string`                | -         | The number in the middle                                  |
| `formatLabel`  | `(value: number) => string`                | -         | The labels on the scale                                   |
| `valueText`    | `(value: number) => string`                | -         | For screen readers. By default the number and the unit    |
| `unit`         | `string`                                   | -         | Below the number                                          |
| `color`        | `string \| (value: number) => string`      | accent    | Colour of the handle and the marks up to it               |
| `name`         | `string`                                   | -         | Name in a form                                            |
| `size`         | `"sm" \| "md"`                             | `"md"`    | 208 or 288 px                                             |
| `isDisabled`   | `boolean`                                  | `false`   | Cannot be turned                                          |
| `isSilent`     | `boolean`                                  | `false`   | No ticks in the hand                                      |
| `isDone`       | `boolean`                                  | `false`   | Turning `true` sends one wave around the marks: time is up |
| `children`     | `Content`                                  | -         | Below the unit                                            |

The other props go to the root `div`. For your own markup, use [`attachRadialDial`](https://cdk.rivetjs.severyn.pro/foundations/radial-dial/).

## Accessibility

- Over the dial is a native range input. It brings the role, the keys, the form value and the gestures of screen readers.
- Arrow keys go one step, Page Up and Page Down a larger one, Home and End to the ends.
- Give it a name with `aria-label` or `aria-labelledby`.
- The wave of `isDone` is only seen. Say that the time is up in a `role="status"` line.
- With reduced motion the dial follows the finger and jumps to the step. There is no wave.

## Related Components

- [RulerSlider](/components/ruler-slider/): The same idea on a straight ruler, for long ranges.
- [Slider](/components/slider/): Rough values and ranges.
- [NumberStepper](/components/number-stepper/): A few steps up or down.
