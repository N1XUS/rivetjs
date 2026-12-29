---
title: InputOTP
description: "A one-time password input component for verification codes and secure authentication"
template: reference
status: experimental
related: [components/input, components/text-field, components/form]
---

`InputOTP` is a one-time-code input: one transparent `<input autocomplete="one-time-code">` over styled slots, so paste, autofill (SMS codes), password managers and the platform caret / selection all work. Built on the in-tree signals port of [input-otp](https://github.com/guilhermerodz/input-otp) 1.5.0.

Notes:

- `class` (container) and `inputClass` (hidden input), not `className` / `inputClassName`.
- `value` takes a two-way signal (`value={code}`) or a string; `onChange` receives the string.
- No `<noscript>` CSS fallback: Rivet JSX rejects inline `<style>` content (the `noScriptCSSFallback` prop is accepted and ignored).
- Shorthand (Rivet addition): no children renders one Group with a Slot per `maxLength` position.

## Usage

```tsx
import { InputOTP } from "@rivetjs/ui/input-otp";
```

::example{id=input-otp-basic}

## Anatomy

```tsx
import { InputOTP } from "@rivetjs/ui/input-otp";

export default () => (
  <InputOTP maxLength={6}>
    <InputOTP.Group>
      <InputOTP.Slot index={0} />
      <InputOTP.Slot index={1} />
      {/* ...rest of the slots */}
    </InputOTP.Group>
    <InputOTP.Separator />
    <InputOTP.Group>
      <InputOTP.Slot index={3} />
      {/* ...rest of the slots */}
    </InputOTP.Group>
  </InputOTP>
);
```

> **InputOTP** is built on top of [input-otp](https://github.com/guilhermerodz/input-otp) by [@guilherme_rodz](https://twitter.com/guilherme_rodz), providing a flexible and accessible foundation for OTP input components.

Additional exported parts: `InputOTP.Root`.

## Examples

### Shorthand

Rivet addition: without children, InputOTP renders one Group with a Slot per `maxLength` position. Use the parts for separators between groups.

::example{id=input-otp-shorthand}

### Variants

The InputOTP component supports two visual variants:

Without `variant` a field takes the colour that fits its ground: grey on a white surface, white on the page and on grey surfaces. A `variant` of your own always wins.

- **`primary`** - White with a shadow, on every ground
- **`secondary`** - Grey without a shadow, on every ground

::example{id=input-otp-variants}

### In Surface

On a [Surface](/components/surface/) the field is grey without a shadow by itself, no `variant` needed.

::example{id=input-otp-on-surface}

### Disabled State

::example{id=input-otp-disabled}

### Four Digits

::example{id=input-otp-four-digits}

### Controlled

Control the value to synchronize with state, clear the input, or implement custom validation.

::example{id=input-otp-controlled}

### On Complete

Use the `onComplete` callback to trigger actions when all slots are filled.

::example{id=input-otp-on-complete}

### Form Example

A complete two-factor authentication form with validation and submission.

::example{id=input-otp-form-example}

### With Pattern

Use the `pattern` prop to restrict input to specific characters. `@rivetjs/ui/input-otp` exports common patterns like `REGEXP_ONLY_CHARS` and `REGEXP_ONLY_DIGITS`.

::example{id=input-otp-with-pattern}

### With Validation

Use `isInvalid` together with validation messages to surface errors.

::example{id=input-otp-with-validation}

### Checked and Confirmed

`isPending`: the code is being checked, its digits pale in turn. `isInvalid`: the row is pushed aside once; take the code away a moment later and its digits leave, last first. `isConfirmed`: the boxes become one result with a tick, the focus leaves so that a phone puts its keyboard away, and a tap does not bring it back. Say each of them in words too.

The example checks in `onChange`: `onComplete` is for the last empty box, it does not fire when somebody corrects one digit of a full code.

::example{id=input-otp-confirmed}

### Own Icon in the Result

`confirmedIcon` stands in place of the tick, `null` leaves it out. The result takes the letters and the corners of the boxes.

::example{id=input-otp-custom-result}

### Pasted with a Dash

`pasteTransformer` cleans what is pasted, `placeholder` is shown one character per box.

::example{id=input-otp-paste}

## Customization

### Tailwind CSS

::example{id=input-otp-custom-styles}

### Global CSS

To customize the InputOTP component classes, you can use the `@layer components` directive.
[Learn more](https://tailwindcss.com/docs/adding-custom-styles#adding-component-classes).

```css
@layer components {
  .input-otp {
    @apply gap-3;
  }

  .input-otp__slot {
    @apply size-12 rounded-xl border-2 font-bold;
  }

  .input-otp__slot[data-active="true"] {
    @apply border-accent-500 ring-2 ring-accent-200;
  }

  .input-otp__separator {
    @apply w-2 h-1 bg-border-strong rounded-full;
  }
}
```

## Decisions

- A digit comes from above into its box, the frame glides on to the next one, and a pasted code runs through. `isAnimated={false}` turns all of it off, and so does reduced motion.
- A code that is there in the first picture stands still, confirmed or not.
- The boxes run from the left in every language, as the digits are read.
- `isPending` does not lock the field: a changed digit is a new code.

## Styling Reference

The component’s parts emit these additional `data-slot` values: `input-otp-group`, `input-otp-slot`, `input-otp-slot-value`, `input-otp-caret`, `input-otp-separator`, `input-otp-result`.

Rivet UI follows the [BEM](https://getbem.com/) methodology to ensure component variants and states are reusable and easy to customize.

### CSS Classes

The InputOTP component uses these CSS classes ([View source styles](https://github.com/N1XUS/rivetjs/blob/main/libs/ui/styles/components/input-otp.css)):

#### Base Classes

- `.input-otp` - Base container
- `.input-otp__input` - The visually transparent native input; the outer `.input-otp` wrapper carries `[data-input-otp-container]`.
- `.input-otp__group` - Group of slots
- `.input-otp__slot` - Individual input slot
- `.input-otp__slot-value` - The character inside a slot
- `.input-otp__caret` - Blinking caret indicator
- `.input-otp__separator` - Visual separator between groups
- `.input-otp__result` - The confirmed code over the boxes
- `.input-otp__result-plate` - Its background
- `.input-otp__result-code`, `.input-otp__result-char` - Its digits, each as wide as the widest one
- `.input-otp__result-icon` - Its tick

#### State Classes

- `.input-otp__slot[data-active="true"]` - Currently active slot
- `.input-otp__slot[data-filled="true"]` - Slot with a character
- `.input-otp__slot[data-disabled="true"]` - Disabled slot
- `.input-otp__slot[data-invalid="true"]` - Invalid slot
- `.input-otp__slot[data-pending="true"]` - Slot of a code that is being checked
- `.input-otp__slot[data-confirmed="true"]` - Slot of a confirmed code, hidden behind the result
- `.input-otp__input[data-disabled="true"]` - Disabled input

### Interactive States

The component supports both CSS pseudo-classes and data attributes for flexibility:

- **Hover**: `:hover` on a slot; the slots do not emit `data-hovered`
- **Active**: `[data-active="true"]` on slot (currently focused)
- **Filled**: `[data-filled="true"]` on slot (contains a character)
- **Disabled**: `[data-disabled="true"]` on the input and slots
- **Invalid**: `[data-invalid="true"]` on slots
- **Pending**: `[data-pending="true"]` on the input and slots
- **Confirmed**: `[data-confirmed="true"]` on the input and slots

## API Reference

See the [full module API](/api/rivetjs/ui/input-otp/) for every named export and part prop type.

### InputOTP

InputOTP uses Rivet’s in-tree signals implementation of input-otp, with styled groups, slots and validation state.

#### Base Props

| Prop         | Type                       | Default   | Description                                                                                                                                          |
| ------------ | -------------------------- | --------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| `maxLength`  | `number`                   | -         | **Required.** Number of input slots.                                                                                                                 |
| `value`      | `string`                   | -         | Controlled value (uncontrolled if not provided).                                                                                                     |
| `onChange`   | `(value: string) => void`  | -         | Handler called when the value changes.                                                                                                               |
| `onComplete` | `(value: string) => void`  | -         | Handler called when all slots are filled.                                                                                                            |
| `class`      | `string`                   | -         | Additional CSS classes for the container.                                                                                                            |
| `inputClass` | `string`                   | -         | CSS classes for the hidden input.                                                                                                                    |
| `variant`    | `"primary" \| "secondary"` | by ground | Visual variant of the component. `primary` is white with a shadow, `secondary` grey without one. Left out: grey on a white surface, white elsewhere. |
| `children`   | `Content`                  | -         | InputOTP.Group, InputOTP.Slot, and InputOTP.Separator components. Omitted: one Group with a Slot per `maxLength` position.                           |
| `isAnimated` | `boolean`                  | `true`    | Motion of digits, frame and result. Read once.                                                                                                       |

#### Validation Props

| Prop                | Type            | Default | Description                               |
| ------------------- | --------------- | ------- | ----------------------------------------- |
| `isDisabled`        | `boolean`       | `false` | Whether the input is disabled.            |
| `isInvalid`         | `boolean`       | `false` | Whether the input is in an invalid state. |
| `isPending`         | `boolean`       | `false` | The code is being checked.                |
| `isConfirmed`       | `boolean`       | `false` | The code was right: read-only, no focus.  |
| `confirmedIcon`     | `Content`       | a tick  | In place of the tick, `null` for none.    |
| `validationErrors`  | `string[]`      | -       | Server-side or custom validation errors.  |
| `validationDetails` | `ValidityState` | -       | HTML5 validation details.                 |

#### Input Props

| Prop               | Type                                                                        | Default                                              | Description                                                                                                      |
| ------------------ | --------------------------------------------------------------------------- | ---------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| `pattern`          | `string`                                                                    | -                                                    | Regex pattern for allowed characters (e.g., `REGEXP_ONLY_DIGITS`).                                               |
| `textAlign`        | `'left' \| 'center' \| 'right'`                                             | `'left'`                                             | Text alignment within slots.                                                                                     |
| `inputMode`        | `'numeric' \| 'text' \| 'decimal' \| 'tel' \| 'search' \| 'email' \| 'url'` | `'numeric'`, `'text'` when `pattern` accepts letters | Virtual keyboard type on mobile devices; letter patterns also default `autoCapitalize` / `autoCorrect` to `off`. |
| `placeholder`      | `string`                                                                    | -                                                    | Placeholder text for empty slots.                                                                                |
| `pasteTransformer` | `(text: string) => string`                                                  | -                                                    | Transform pasted text (e.g., remove hyphens).                                                                    |

#### Form Props

| Prop        | Type      | Default | Description                               |
| ----------- | --------- | ------- | ----------------------------------------- |
| `name`      | `string`  | -       | Name attribute for form submission.       |
| `autoFocus` | `boolean` | -       | Whether to focus the first slot on mount. |

### InputOTP.Group

| Prop       | Type      | Default | Description                           |
| ---------- | --------- | ------- | ------------------------------------- |
| `class`    | `string`  | -       | Additional CSS classes for the group. |
| `children` | `Content` | -       | InputOTP.Slot components.             |

### InputOTP.Slot

| Prop    | Type     | Default | Description                                 |
| ------- | -------- | ------- | ------------------------------------------- |
| `index` | `number` | -       | **Required.** Zero-based index of the slot. |
| `class` | `string` | -       | Additional CSS classes for the slot.        |

### InputOTP.Separator

| Prop    | Type     | Default | Description                               |
| ------- | -------- | ------- | ----------------------------------------- |
| `class` | `string` | -       | Additional CSS classes for the separator. |

### Exported Patterns

Common regex patterns are re-exported from input-otp for convenience:

```tsx
import { REGEXP_ONLY_CHARS, REGEXP_ONLY_DIGITS, REGEXP_ONLY_DIGITS_AND_CHARS } from "@rivetjs/ui/input-otp";

// Use with pattern prop
<InputOTP pattern={REGEXP_ONLY_DIGITS} maxLength={6}>
  {/* ... */}
</InputOTP>;
```

- **REGEXP_ONLY_DIGITS** - Only numeric characters (0-9)
- **REGEXP_ONLY_CHARS** - Only alphabetic characters (a-z, A-Z)
- **REGEXP_ONLY_DIGITS_AND_CHARS** - Alphanumeric characters (0-9, a-z, A-Z)

::api{symbol="@rivetjs/ui/input-otp#InputOTPRootProps"}

## Accessibility

A single native `<input>` holds the value (`inputmode="numeric"` by default, `"text"` when the pattern accepts letters, `maxlength`, `pattern`), so screen readers, autofill and paste see one text field; the slots are presentational. Connect a visible label with an id, `<Label for="code">` and `<InputOTP id="code">`, or name the field with `aria-label` / `aria-labelledby`.

## Related Components

- [Input](/components/input/): Single-line text input built on React Aria.
- [Form](/components/form/): Form validation and submission handling.
- [Surface](/components/surface/): Base container surface.
