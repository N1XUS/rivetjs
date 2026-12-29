---
title: Field motion
description: "Errors that come out of their field, a password uncovered in place, a search that is cleared, a code in boxes."
template: guide
status: experimental
related: [components/form, components/search-field, foundations/text-transition, foundations/gestures]
---

Four small modules move what changes in a field. The page is complete without them: load them at the first interaction, and what happens before they are there happens at once. The fields of `@rivetjs/ui` do it that way.

With reduced motion all of them change at once, and nothing runs at rest.

## Error messages

`moveFieldMessage` is the `motion` of [`FieldError`](/components/form/). The message comes out from behind its field, what follows makes room, and a field that is sent wrong is pushed aside once.

```tsx check
import { FieldError } from "@rivetjs/cdk/form";
import { moveFieldMessage } from "@rivetjs/cdk/field-message";
import { Input } from "@rivetjs/cdk/input";
import { Label } from "@rivetjs/cdk/label";
import { TextField } from "@rivetjs/cdk/text-field";

export const Email = () => (
  <TextField isRequired name="email" type="email">
    <Label>Email</Label>
    <Input />
    <FieldError motion={moveFieldMessage} />
  </TextField>
);
```

- Another reason in the same place turns into the new words.
- Help text (`slot="description"`) that your styles hide while the field is invalid makes room for the message and comes back.
- Everything wrong in one form is one change. The page is laid out twice, however many fields are wrong.
- `nudgeField(element)` is the push alone.

## A password in its field

```tsx check
import { attachPasswordReveal } from "@rivetjs/cdk/password-reveal";

export function toggle(input: HTMLInputElement, button: HTMLButtonElement): void {
  const reveal = attachPasswordReveal(input);
  // The field keeps the focus and a phone its keyboard.
  button.addEventListener("mousedown", (event) => event.preventDefault());
  button.addEventListener("click", () => reveal.show(!reveal.isVisible));
}
```

An edge runs along the field and uncovers the letters. They are the letters of the field itself; only the dots are a copy, laid out by the browser with the styles of the field. So any font, padding, border or direction works. Typing, leaving the field and sending the form end the motion at once.

## A search that is cleared

`moveClearedSearch` is the `motion` of [`SearchField`](/components/search-field/). The old words leave towards the start. Meanwhile the input has `data-cleared`, for a placeholder that follows:

```css
input[data-cleared]::placeholder {
  animation: placeholder-in 0.3s 0.1s backwards;
}
@keyframes placeholder-in {
  from {
    opacity: 0;
    transform: translateX(10px);
  }
}
```

## A code in boxes

`attachCodeMotion` watches boxes that you render. Put digits in and take them out as always, and mark the state:

| Attribute        | On                            | What happens                                                 |
| ---------------- | ----------------------------- | ------------------------------------------------------------ |
| `data-active`    | the box that is typed into    | Its frame glides on when another box gets it.                |
| `data-invalid`   | the row, or the `input` in it | The row is pushed aside once.                                |
| `data-confirmed` | the row, or the `input` in it | The digits come from their boxes into the result you put in. |

```tsx check
import { attachCodeMotion } from "@rivetjs/cdk/code-motion";

export const watchCode = (row: HTMLElement) =>
  attachCodeMotion(row, {
    slot: ".box",
    value: ".digit",
    result: ".result",
    char: ".result-digit",
    plate: ".result-plate",
    mark: ".result-tick",
  });
```

- `value` is one element while there is a digit, and none in an empty box. Several at once run through, one after the other.
- The row and the boxes need `position: relative`. At rest the look of the result is yours: hide the boxes, put the plate where they were.
- `destroy()` ends it.
