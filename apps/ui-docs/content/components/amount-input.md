---
title: AmountInput
description: "An amount on a keypad: digits land one by one, it knows the balance, and Send shows whether it went through."
template: reference
status: experimental
related: [components/currency-swap, components/number-field, components/animated-number, components/slide-to-confirm]
---

Use it where one amount is the whole screen: sending money, topping up, a donation. For an amount among other fields, use [NumberField](/components/number-field/). The behaviour alone, for your own markup: [`@rivetjs/cdk/amount-input`](site:cdk/foundations/amount-input/).

## Usage

```tsx
import { AmountInput } from "@rivetjs/ui/amount-input";
```

::example{id=amount-input-basic}

## Anatomy

```tsx
import { AmountInput } from "@rivetjs/ui/amount-input";

export default () => (
  <AmountInput onSend={(cents) => fetch(`/transfer?cents=${cents}`, { method: "POST" })}>
    <AmountInput.Value>
      <AmountInput.Field />
    </AmountInput.Value>
    <AmountInput.Note />
    <AmountInput.Aside>Yours: presets, a message</AmountInput.Aside>
    <AmountInput.Keypad>{(key) => <AmountInput.Key value={key} />}</AmountInput.Keypad>
    <AmountInput.Result />
    <AmountInput.Submit done={<AmountInput.Done />} />
  </AmountInput>
);
```

Without one of these parts in its children the root draws them all, `Aside` left out, and the children stand above the number. With one, only what you write is there, in your order. `Result` has a place of its own wherever you write it: under the amount when it was sent.

Amounts are whole numbers of the smallest unit: `124050` is €1,240.50, and in yen `1200` is ¥1,200. [`@rivetjs/cdk/money`](site:cdk/foundations/money/) formats, reads, splits and converts them.

## Examples

### Disabled

::example{id=amount-input-disabled}

### Controlled

::example{id=amount-input-controlled}

### When It Does Not Go Through

::example{id=amount-input-failed}

`onSend` returns a promise. The button closes to a circle and waits for it. When it is rejected, the amount stays, the reason stands under it and the button offers another try. `labels.error` turns the error into words.

### Other Currencies

::example{id=amount-input-currencies}

`currency` decides how many decimals there are, and `locale` where the symbol and the separators go. The decimal key shows the sign of the language, and it is empty for a currency without decimals.

### Presets, a Second Currency, Own Keys

::example{id=amount-input-custom-layout}

`useAmountInput()` gives a component of yours the amount and what can be done with it. What stands in an `Aside` goes away while the amount is on its way.

### Custom Button and Result

::example{id=amount-input-custom-result}

The button still closes, waits and gets its tick by itself. Links and buttons in your `Result` can be reached as soon as it was sent.

### In a Form

::example{id=amount-input-form}

With `showKeypad={false}` people type on the keyboard of their device. `value` takes a signal, so presets are buttons that write to it. `name` sends the typed text with the form.

### Sending Money

::example{id=amount-input-send}

## Customization

### Tailwind CSS

::example{id=amount-input-custom-styles}

### Global CSS

```css
@layer components {
  .amount-input {
    --amount-input-size: 48px;
    --amount-input-sent: var(--accent);
    --amount-input-sent-foreground: var(--accent-foreground);
  }

  .amount-input__key {
    @apply text-xl;
  }
}
```

The variables are set on the root, so give them to `.amount-input` itself, not to a parent.

## Decisions

- A key counts when the finger lifts. A scroll that begins on a key types nothing.
- Give the root a height. The number takes the space that is left, and the result needs that space too: at least 480 px with the keypad.
- A press on the balance takes all of it.
- The balance under the amount goes down by what was sent, until your app passes another `balance`.
- The result closes by itself after `closeAfter`. A mouse that moves on it, keyboard focus and a hidden tab hold it. With `closeAfter={0}` it stays.
- `onChange` comes with every key, `onStateChange` when the button starts to wait, when it was sent and when it failed.
- A `Field` with an `id`, or with `aria-labelledby`, has no name of ours: connect a `<label>`.

## Styling Reference

### CSS Classes

- `.amount-input` - The root.
- `.amount-input__value`, `.amount-input__fit`, `.amount-input__number` - The space for the number, and the number.
- `.amount-input__field` - The text field over it.
- `.amount-input__note`, `.amount-input__balance`, `.amount-input__reason` - The line under the number.
- `.amount-input__aside` - Something of yours between the parts.
- `.amount-input__pad`, `.amount-input__key`, `.amount-input__key-label` - The keypad.
- `.amount-input__send`, `.amount-input__face`, `.amount-input__cut`, `.amount-input__paint`, `.amount-input__body`, `.amount-input__send-label`, `.amount-input__wait`, `.amount-input__check` - The button and what is on it.
- `.amount-input__result`, `.amount-input__title`, `.amount-input__line`, `.amount-input__money` - The words after it was sent.
- `.amount-input__done`, `.amount-input__fill`, `.amount-input__label` - The button that closes the result.
- `.amount-input__halo` - The ring around the mark.

### CSS Variables

- `--amount-input-size` - Font size of the number.
- `--amount-input-key-height`, `--amount-input-button-height` - Heights.
- `--amount-input-sent`, `--amount-input-sent-foreground` - Colours of the mark.

### Data Attributes

- `[data-state="sending"]`, `[data-state="sent"]` - On the root while it waits and while the result is open.
- `[data-empty]`, `[data-over]`, `[data-failed]` - Nothing typed, more than the balance, the last try failed.
- `[data-disabled="true"]` - Disabled.
- `[data-slot]`: `amount-input`, `amount-input-value`, `amount-input-number`, `amount-input-field`, `amount-input-balance`, `amount-input-over`, `amount-input-error`, `amount-input-aside`, `amount-input-pad`, `amount-input-key`, `amount-input-result`, `amount-input-done`, `amount-input-send`, `amount-input-status`.

## API Reference

See the [full module API](/api/rivetjs/ui/amount-input/) for every named export and prop type.

| Prop            | Type                                       | Default   | Description                                                           |
| --------------- | ------------------------------------------ | --------- | --------------------------------------------------------------------- |
| `value`         | `number \| Signal<number> \| () => number` | -         | The amount in the smallest unit. A signal is written too              |
| `defaultValue`  | `number`                                   | `0`       | The first amount, when nobody holds it                                |
| `onChange`      | `(amount: number) => void`                 | -         | With every key                                                        |
| `currency`      | `string`                                   | `"USD"`   | ISO 4217 code                                                         |
| `locale`        | `string`                                   | provider  | Language of the number                                                |
| `balance`       | `number`                                   | -         | What there is. More cannot be sent                                    |
| `onSend`        | `(amount: number) => unknown`              | -         | Sends the amount, may return a promise. Without it there is no button |
| `onStateChange` | `(state, error?) => void`                  | -         | `"idle"`, `"sending"`, `"sent"`. The error comes with `"idle"`        |
| `closeAfter`    | `number`                                   | `4200`    | Milliseconds until the result closes; `0` leaves it open              |
| `showKeypad`    | `boolean`                                  | `true`    | `false`: the keyboard of the device                                   |
| `maxLength`     | `number`                                   | `7`       | Digits before the decimal sign                                        |
| `name`          | `string`                                   | -         | Name in a form                                                        |
| `isDisabled`    | `boolean`                                  | `false`   | Nothing can be typed or sent                                          |
| `isSilent`      | `boolean`                                  | `false`   | No ticks in the hand                                                  |
| `labels`        | `Partial<AmountInputLabels>`               | English   | The words, see below                                                  |
| `children`      | `Content`                                  | all parts | Above the number, or the whole layout when a part is in it            |

The other props go to the root `div`.

### Parts

Each takes `class`, `style`, `ref` and the attributes of its element. A handler of yours runs before ours, and `event.preventDefault()` in a click or key handler keeps ours from running. To keep a gesture from starting, use `isDisabled`.

| Part                 | `children`                                                                                     | Default                               |
| -------------------- | ---------------------------------------------------------------------------------------------- | ------------------------------------- |
| `AmountInput.Value`  | Over the number                                                                                | `Field`                               |
| `AmountInput.Field`  | None, it is the `<input>`                                                                      | -                                     |
| `AmountInput.Note`   | `Content`, or a function of `balance()`, `over()`, `error()`, `takeAll()`, `defaultChildren()` | The balance, or what is wrong         |
| `AmountInput.Aside`  | Yours                                                                                          | -                                     |
| `AmountInput.Keypad` | `(key) => Content`                                                                             | Our keys                              |
| `AmountInput.Key`    | On the key                                                                                     | The digit, the decimal sign, the icon |
| `AmountInput.Result` | `Content`, or a function of `amount()`, `balance()`, `close()`                                 | "Sent", and what is left              |
| `AmountInput.Submit` | `Content`, or a function of `amount()`, `state()`, `hasFailed()`                               | The words of `labels`                 |
| `AmountInput.Done`   | On the button that closes the result                                                           | `labels.done`                         |

| Prop    | Of       | Type       | Default                        | Description                                                     |
| ------- | -------- | ---------- | ------------------------------ | --------------------------------------------------------------- |
| `keys`  | `Keypad` | `string[]` | 1 to 9, `"."`, `"0"`, `"back"` | Three in a row. `"00"` types two digits, `""` is an empty place |
| `value` | `Key`    | `string`   | required                       | What it types                                                   |
| `done`  | `Submit` | `Content`  | `Done`                         | The button that closes the result, in the same place            |

### useAmountInput

For a component of yours inside.

| State or action             | Type                            | Description                           |
| --------------------------- | ------------------------------- | ------------------------------------- |
| `value()`, `text()`         | `number`, `string`              | The amount, and as it stands there    |
| `state()`                   | `"idle" \| "sending" \| "sent"` |                                       |
| `error()`                   | `string`                        | The words after it failed, else empty |
| `balance()`                 | `number \| undefined`           | What is left                          |
| `isOver()`, `isEmpty()`     | `boolean`                       | More than there is; nothing typed     |
| `type(key)`, `take(amount)` |                                 | Presses a key; a whole amount at once |
| `send()`, `close()`         |                                 | Sends it; closes the result           |

### Labels

| Label                     | Default                                             |
| ------------------------- | --------------------------------------------------- |
| `amount`                  | "Amount"                                            |
| `send(amount)`            | "Send €12.50"                                       |
| `retry`                   | "Try again"                                         |
| `sending`, `sent`         | "Sending", "Sent"                                   |
| `done`                    | "Done"                                              |
| `balance`, `useAll`       | "Balance", "Use all of it"                          |
| `over(amount)`            | "€3.00 more than you have"                          |
| `error`                   | "It did not go through", or a function of the error |
| `deleteKey`, `decimalKey` | "Delete", "Decimal point"                           |

## Accessibility

- Under the number is a text field: it has the name, takes a paste, and every key works without the keypad. Enter sends, and closes the result.
- With the keypad the field asks a phone not to open its own keyboard.
- More than the balance makes the field invalid. The line that says how much is missing describes it.
- One live region says once that it waits, that it was sent, what is left, or why it failed.
- After it was sent, focus goes to the button that closes the result, and back to the field after that.
- With reduced motion nothing slides, and the result stays until somebody closes it.

## Related Components

- [NumberField](/components/number-field/): A number among other fields.
- [CurrencySwap](/components/currency-swap/): An amount in two currencies.
- [SlideToConfirm](/components/slide-to-confirm/): A step that should not be made by one tap. Leave `onSend` out and put it below.
- [AnimatedNumber](/components/animated-number/): A number that only shows.
