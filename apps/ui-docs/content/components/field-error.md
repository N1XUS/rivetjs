---
title: FieldError
description: "Displays validation error messages for form fields."
template: reference
status: experimental
related: []
---

`FieldError` says what is wrong with a field, under it, for as long as it is wrong. Every field of the library takes it: text and number fields, selects, checkbox groups, date fields. It is the [FieldError](site:cdk/components/form/) of the cdk with the look and motion of the library.

## Usage

```tsx
import { FieldError } from "@rivetjs/ui/field-error";
```

::example{id=field-error-basic}

## Anatomy

```tsx
<TextField isRequired>
  <Label />
  <Input />
  <Description />
  <FieldError />
</TextField>
```

Without children it says what the validation found: your `validate`, the errors of the server, or the browser.

## Examples

### Different Reasons

`validate` returns the reason. When the reason changes in place, the words turn into the new ones.

::example{id=field-error-reasons}

### With a Description

The help text makes room for the reason and comes back once the field is right.

::example{id=field-error-with-description}

### Custom Message

A function gets the result of the validation.

::example{id=field-error-custom-message}

### Without Motion

::example{id=field-error-without-motion}

### A Form with Several Fields

Send it empty: every wrong field is pushed aside once, and what is below makes room.

::example{id=field-error-checkout}

## Customization

### Tailwind CSS

::example{id=field-error-custom-styles}

### Global CSS

To customize the FieldError component classes, you can use the `@layer components` directive. [Learn more](https://tailwindcss.com/docs/adding-custom-styles#adding-component-classes).

```css
@layer components {
  .field-error {
    @apply font-medium text-danger;
  }
}
```

## Decisions

- The message comes out from behind the field, and what follows slides down. It goes back the same way.
- A field is pushed aside when something is sent or committed with it wrong, never while somebody types.
- An error that is there in the first picture stands still. So does everything with reduced motion.

## Styling Reference

Rivet UI follows the [BEM](https://getbem.com/) methodology to ensure component variants and states are reusable and easy to customize.

### CSS Classes

The FieldError component uses these CSS classes ([View source styles](https://github.com/N1XUS/rivetjs/blob/main/libs/ui/styles/components/field-error.css)):

#### Base Classes

- `.field-error` - Base error styles with danger color
- Only shows when the `data-visible` attribute is present
- Text is truncated with ellipsis for long messages

## API Reference

See the [full module API](/api/rivetjs/ui/field-error/) for every named export and part prop type.

### FieldError

| Prop         | Type                                                     | Default | Description                                                                                                     |
| ------------ | -------------------------------------------------------- | ------- | --------------------------------------------------------------------------------------------------------------- |
| `class`      | `string`                                                 | -       | Additional CSS classes                                                                                          |
| `children`   | `Content \| ((validation: ValidationResult) => Content)` | -       | Error message content or render function                                                                        |
| `isAnimated` | `boolean`                                                | `true`  | The message comes out of its field, the form makes room, a field that is sent wrong is pushed aside. Read once. |

::api{symbol="@rivetjs/ui/field-error#FieldErrorRootProps"}

## Accessibility

The field links the error with `aria-describedby` and sets `aria-invalid` on the input while it is invalid.

The FieldError component ensures accessibility by:

- Using proper ARIA attributes for error announcement
- Supporting screen readers with semantic HTML
- Providing visual and programmatic error indication
- Automatically managing visibility based on validation state

## Related Components

- [TextField](/components/text-field/): Composition-friendly fields with labels and validation.
- [Input](/components/input/): Single-line text input built on React Aria.
- [TextArea](/components/text-area/): Multiline text input with focus management.
