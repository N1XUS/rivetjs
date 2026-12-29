---
title: EffortSlider
description: "A slider with named levels, for how much work an answer is worth. The last level lights up."
template: reference
status: experimental
related: [components/model-picker, components/slider, components/border-beam, components/prompt-input]
---

A [Slider](/components/slider/) whose steps have names. Each level says what it is good for and what it costs. The last one is special: its light grows out of the handle, sparks fly and fall, and fine dust keeps falling while it is chosen.

## Usage

```tsx
import { EffortSlider } from "@rivetjs/ui/effort-slider";
```

::example{id=effort-slider-basic}

## Anatomy

Without children you get all of this:

```tsx
import { EffortSlider } from "@rivetjs/ui/effort-slider";

export default () => (
  <EffortSlider>
    <EffortSlider.Header>
      <EffortSlider.Label />
      <EffortSlider.Value />
      <EffortSlider.Badge />
    </EffortSlider.Header>
    <EffortSlider.Track>
      <EffortSlider.Thumb />
    </EffortSlider.Track>
    <EffortSlider.Hint />
  </EffortSlider>
);
```

## Examples

### Own levels

::example{id=effort-slider-levels}

Two levels are enough. `tone: "warning"` colours a level amber, `tone: "ultra"` gives it the light, on whichever level you put it.

### Custom layout

::example{id=effort-slider-custom-layout}

`Value`, `Hint` and `Badge` take a function that gets the level.

## Customization

### Colours

::example{id=effort-slider-custom-styles}

### CSS variables

| Variable                                                       | Description                                      |
| -------------------------------------------------------------- | ------------------------------------------------ |
| `--effort-line`, `--effort-knob`                               | Thickness of the line, size of the handle        |
| `--effort-color`, `--effort-warning`                           | Line of an ordinary level and of a `warning` one |
| `--effort-from`, `--effort-via`, `--effort-to`, `--effort-end` | The four colours of the light, sparks and dust   |

## Decisions

- Ordinary levels change colour in place. Only `ultra` gets movement, and it plays its entrance when somebody chooses it, not when the page loads with it.
- Sparks stay inside the nearest box with `data-effort-ground`, or the slider itself. Put the attribute on a panel to give them its floor and walls.
- The handle follows the finger freely and settles on a level when you let go.

## Styling Reference

- `.effort-slider`, `.effort-slider__header`, `.effort-slider__label`, `.effort-slider__value`, `.effort-slider__badge`, `.effort-slider__hint`
- `[data-tone]` on the root: `default`, `warning`, `ultra`.
- `.effort-light-text` and `.effort-light-fill` with the same `data-tone` give a word or a button of yours the light.

## API Reference

See the [full module API](/api/rivetjs/ui/effort-slider/) for every named export.

### EffortSlider

It also takes the props of [Slider](/components/slider/) that do not concern its numbers.

::api{symbol="@rivetjs/ui/effort-slider#EffortSliderRootProps"}

### EffortLevel

::api{symbol="@rivetjs/ui/effort-slider#EffortLevel"}

### useEffortSlider

For a component of yours inside: `level()`, `levels()`, `select(id)`.

## Accessibility

- A native range input: arrow keys, Home and End. A screen reader hears the name of the level and its badge, not a number.
- With reduced motion the last level has its colours and nothing flies.

## Related Components

- [ModelPicker](/components/model-picker/): This slider together with a list of models.
- [Slider](/components/slider/): For numbers.
