---
title: ModelPicker
description: "A button that says which model answers and how hard it thinks, and a panel to change both."
template: reference
status: experimental
related: [components/effort-slider, components/prompt-input, components/border-beam, components/context-meter]
---

One small button in the message field for two choices people make together: which model, and how much effort. The words in the button change as soon as the choice does.

## Usage

```tsx
import { ModelPicker } from "@rivetjs/ui/model-picker";
```

::example{id=model-picker-basic}

At the last level the message field gets a turning border: a [BorderBeam](/components/border-beam/) with `look="line"`, switched on by the same signal.

## Anatomy

```tsx
import { ModelPicker } from "@rivetjs/ui/model-picker";

export default () => (
  <ModelPicker models={[{ id: "deep", name: "Deep" }]}>
    <ModelPicker.Trigger>
      <ModelPicker.Name />
      <ModelPicker.Level />
      <ModelPicker.Indicator />
    </ModelPicker.Trigger>
    <ModelPicker.Popover>
      <ModelPicker.List>{(model) => <ModelPicker.Item model={model} />}</ModelPicker.List>
      <ModelPicker.Effort />
      <ModelPicker.Option label="Big tasks" />
    </ModelPicker.Popover>
  </ModelPicker>
);
```

Without children you get the button, the list and the effort slider.

## Examples

### Models only

::example{id=model-picker-models-only}

`levels={null}` leaves the slider out. A model with `isDisabled` is shown and cannot be picked.

### Custom row

::example{id=model-picker-custom-item}

### Own levels

`levels` takes the same list as [EffortSlider](/components/effort-slider/#own-levels).

### A switch in the panel

`ModelPicker.Option` is a [Switch](/components/switch/) with its words first. `ModelPicker.Flag` shows in the button that it is on: the icon makes its own place and gives it back.

## Decisions

- Picking a model leaves the panel open, because effort is often changed next. Escape or a press outside closes it.
- The mark behind the chosen row travels to the next one. The row itself never moves.

## Styling Reference

- `.model-picker__trigger`, `.model-picker__name`, `.model-picker__level`, `.model-picker__flag`, `.model-picker__indicator`
- `.model-picker__popover`, `.model-picker__list`, `.model-picker__item`, `.model-picker__mark`, `.model-picker__option`

## API Reference

See the [full module API](/api/rivetjs/ui/model-picker/) for every named export.

### ModelPicker

::api{symbol="@rivetjs/ui/model-picker#ModelPickerRootProps"}

### PickerModel

::api{symbol="@rivetjs/ui/model-picker#PickerModel"}

### Labels

::api{symbol="@rivetjs/ui/model-picker#ModelPickerLabels"}

### useModelPicker

For a component of yours inside: `model()`, `level()`, `selectModel(id)`, `selectLevel(id)`, `isOpen()`, `setOpen(isOpen)`.

## Accessibility

- The button's name says both choices: "Model: Balanced, effort: Medium".
- The models are a listbox: arrow keys move, Enter or Space picks.

## Related Components

- [EffortSlider](/components/effort-slider/): The slider alone.
- [PromptInput](/components/prompt-input/): Where the button usually lives.
