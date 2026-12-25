---
title: NumberStepper
description: "A compact pill stepper for small counts: round minus / plus buttons around an editable value whose digits roll."
template: reference
status: experimental
related: [components/number-field, components/slider]
---

`NumberStepper` adjusts small numbers such as guests, seats or quantities. The buttons step the value and turn off at the bounds, the value stays editable (type a number and press Enter), and only the digits that change roll. A held button counts on by itself; on touch the number stands above the finger. It is the [cdk NumberField](site:cdk/components/number-field/), so every NumberField option works: bounds, step, `formatOptions`, locale, validation and form submission.

## Usage

```tsx
import { NumberStepper } from "@rivetjs/ui/number-stepper";
```

::example{id=number-stepper-basic}

## Anatomy

```tsx
import { Label } from "@rivetjs/ui/label";
import { NumberStepper } from "@rivetjs/ui/number-stepper";

export default function Quantity() {
  return (
    <NumberStepper defaultValue={1} minValue={0}>
      <Label>Quantity</Label>
      <NumberStepper.Group>
        <NumberStepper.DecrementButton />
        <NumberStepper.Value />
        <NumberStepper.IncrementButton />
      </NumberStepper.Group>
    </NumberStepper>
  );
}
```

`NumberStepper.Value` renders the real input with transparent text and a display above it. On a step the display rolls its digits, up for more and down for less; the next step takes over from where they are. What you type stands there at once. The display stays while the input has focus (a button press focuses it), so every step can be seen. The input's own text shows only while you edit it: typing, a click into the text or caret keys. With `prefers-reduced-motion` nothing rolls.

Additional exported parts: `NumberStepper.Root`.

## Examples

### Shorthand

Rivet addition: without children, NumberStepper renders its Group with the decrement button, the value and the increment button. Use the parts for custom icons or a custom value display.

::example{id=number-stepper-shorthand}

### Guest Picker

::example{id=number-stepper-guest-picker}

### Controlled

Pass a two-way `Signal<number | null>` as `value`: the stepper writes each change, and writing the signal updates the display. A plain value such as `value={line().qty}` is controlled: the stepper shows the expression, follows every change of it, and `onChange` reports each step.

::example{id=number-stepper-controlled}

### Custom Icons

::example{id=number-stepper-custom-icons}

### Custom Value

`format(value)` replaces the displayed text (the input keeps the field's formatting for editing). A function child renders the display itself and gets `{ value, text }` accessors.

::example{id=number-stepper-custom-value}

### Words for Values

Rivet addition: `valueLabel` gives the words for a value that means something of its own. Return `undefined` for a plain number. The words stand in the pill and are announced, and the pill keeps the width of the longest text of its range. The number stays in the input, so it can be typed.

::example{id=number-stepper-words}

### Out of the Plus Button

Rivet addition: `isCollapsible` is for things that are not there at zero, such as goods in a cart. At `minValue` (0 unless given) only the plus button is left, and the pill comes out of it. One step above it, minus shows a bin. A held minus stops there: taking the thing away is a press of its own. When the pill closes, the plus button has the focus.

::example{id=number-stepper-collapsible}

### Disabled

::example{id=number-stepper-disabled}

### Min Max Values

::example{id=number-stepper-min-max}

### Reversed Layout

The parts render in the order you write them.

::example{id=number-stepper-reversed}

### Sizes

::example{id=number-stepper-sizes}

### With Custom Buttons

::example{id=number-stepper-custom-buttons}

### With Format Options

::example{id=number-stepper-format-options}

### With Label

::example{id=number-stepper-label}

### With Step

::example{id=number-stepper-step}

## Styling Reference

The component’s parts emit these additional `data-slot` values: `number-stepper-decrement-icon`, `number-stepper-increment-icon`.

### CSS Classes

Rivet-authored, in the vendored format (`@rivetjs/ui/styles` includes them):

- `.number-stepper` - The field (label, group, description, error). Sizes `.number-stepper--sm` / `--md` / `--lg`.
- `.number-stepper__group` - The pill; focus ring while the input has keyboard focus, invalid ring, disabled.
- `.number-stepper__button` (+ `.number-stepper__decrement-button` / `.number-stepper__increment-button`) - Round buttons; hover, pressed scale, focus ring, faded when disabled.
- `.number-stepper__value` - Wrapper of the input and the display.
- `.number-stepper__input` - The editable input (transparent text unless the value is being edited).
- `.number-stepper__display` - The animated display (`aria-hidden`).
- `.number-stepper__sizer` - The longest texts of the range, not visible (`valueLabel`): they hold the width.
- `.number-stepper__track` - The background of a pill that opens and closes (`isCollapsible`).
- `.value-bubble`, `.value-bubble--lifted` - The number above the finger.

### CSS Variables

| Variable                       | Default (md) | Description                  |
| ------------------------------ | ------------ | ---------------------------- |
| `--number-stepper-height`      | `2.25rem`    | Pill height                  |
| `--number-stepper-button`      | `1.75rem`    | Button size                  |
| `--number-stepper-font-size`   | `--text-sm`  | Value text size              |
| `--number-stepper-value-width` | `3ch`        | Minimum width of the value   |
| `--number-stepper-fill`        | `--default`  | Colour of a collapsible pill |

### Data Attributes

- `[data-slot]`: `number-stepper`, `number-stepper-group`, `number-stepper-decrement-button`, `number-stepper-increment-button`, `number-stepper-value`, `number-stepper-input`, `number-stepper-display`, `number-stepper-sizer`, `number-stepper-track`, `number-stepper-remove-icon`.
- Root: `[data-disabled]`, `[data-invalid]`, `[data-readonly]`, `[data-required]`. Buttons: `[data-hovered]`, `[data-pressed]`, `[data-focus-visible]`, `[data-disabled]`. Value: `[data-editing]` while the text is being edited (raw input shown, display hidden). Group with `isCollapsible`: `[data-collapsed]` at the lowest value, `[data-last]` one step above it.

## API Reference

See the [full module API](/api/rivetjs/ui/number-stepper/) for every named export and part prop type.

### NumberStepper

| Prop            | Type                                     | Default | Description                                                                  |
| --------------- | ---------------------------------------- | ------- | ---------------------------------------------------------------------------- |
| `size`          | `"sm"` \| `"md"` \| `"lg"`               | `"md"`  | Pill, button and text size                                                   |
| `value`         | `number` \| `Signal<number \| null>`     | -       | Value (controlled; a Signal is two-way)                                      |
| `defaultValue`  | `number`                                 | -       | Initial value (uncontrolled)                                                 |
| `onChange`      | `(value: number) => void`                | -       | Called with the committed value                                              |
| `minValue`      | `number`                                 | -       | Lower bound                                                                  |
| `maxValue`      | `number`                                 | -       | Upper bound                                                                  |
| `step`          | `number`                                 | `1`     | Step of the buttons and arrow keys                                           |
| `formatOptions` | `Intl.NumberFormatOptions`               | -       | Number formatting                                                            |
| `isDisabled`    | `boolean \| (() => boolean)`             | `false` | Disables the stepper                                                         |
| `name`          | `string`                                 | -       | Form field name (hidden input)                                               |
| `valueLabel`    | `(value: number) => string \| undefined` | -       | Rivet: words for a value, `"Off"` for 0                                      |
| `isCollapsible` | `boolean`                                | `false` | Rivet: the plus button alone at the lowest value. Read once                  |
| `isAnimated`    | `boolean`                                | `true`  | Rivet: digits roll, a held button counts on. `false`: plain steps. Read once |
| `class`         | `string` \| render-prop function         | -       | Additional CSS classes                                                       |

### NumberStepper.Value

| Prop           | Type                                        | Default | Description            |
| -------------- | ------------------------------------------- | ------- | ---------------------- |
| `format`       | `(value: number \| null) => string`         | -       | Displayed text         |
| `children`     | `Content` \| `({ value, text }) => Content` | -       | Custom display         |
| `class`        | `string` \| render-prop function            | -       | Classes of the input   |
| `wrapperClass` | `string`                                    | -       | Classes of the wrapper |

### NumberStepper.Group / .DecrementButton / .IncrementButton

Group takes the cdk `Group` props. The buttons take cdk `Button` props (the `slot` is fixed); `children` replace the default icon.

::api{symbol="@rivetjs/ui/number-stepper#NumberStepperRootProps"}

## Accessibility

the value is the NumberField's text input (`aria-roledescription="Number field"`): arrow keys, Page Up / Down, Home / End and typing work as in NumberField, and screen readers announce the value. The display over it is `aria-hidden`; words of `valueLabel` describe the input. The buttons are labelled "Decrease" / "Increase" plus the field label. Give the root a `Label` or an `aria-label`.

## Related Components

- [NumberField](/components/number-field/): A full-width numeric input with steppers.
- [Slider](/components/slider/): Pick a value on a track.
