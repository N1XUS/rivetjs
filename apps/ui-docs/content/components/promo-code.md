---
title: PromoCode
description: "A promo code that is typed, checked and accepted in one pill, and rolls the discount down to the total."
template: reference
status: experimental
related: [components/price-range, components/text-field, components/animated-number, components/amount-input]
---

Use it in a basket or a checkout. It asks your app whether a code is good and shows the answer in the place where the code was typed.

## Usage

::example{id=promo-code-bill}

## Anatomy

```tsx
import { PromoCode, type PromoAnswer } from "@rivetjs/ui/promo-code";

const check = async (code: string): Promise<PromoAnswer> => {
  const response = await fetch(`/codes/${encodeURIComponent(code)}`);
  return response.json();
};

export default () => (
  <PromoCode currency="EUR" onApply={check}>
    <PromoCode.Field />
    <PromoCode.Summary>
      <PromoCode.Line amount={11800}>3 products</PromoCode.Line>
      <PromoCode.Discount />
      <PromoCode.Line amount={11800} isTotal>
        Total
      </PromoCode.Line>
    </PromoCode.Summary>
  </PromoCode>
);
```

`onApply` returns an answer or a promise of one:

| Answer                                    | Shows                                                        |
| ----------------------------------------- | ------------------------------------------------------------ |
| `{ status: "accepted", amount?, label? }` | The pill closes around the code, the discount row slides out |
| `{ status: "refused", reason }`           | The reason in red. The code stays, ready to be corrected     |
| `{ status: "waiting", reason }`           | What is missing. The code is good, only not yet              |
| A rejected promise                        | `labels.failed`. The code stays and can be sent again        |

`amount` is what the code takes off, in the smallest unit: `1000` is €10. The amounts of the lines are yours: keep the answer in a signal and work them out from it.

## Examples

### A code that waits

::example{id=promo-code-waiting}

`code` and `answer` take signals. Here `answer` is computed from the basket, so a code that waited starts to work without being sent again, and stops when a product is taken out.

### When no answer comes

::example{id=promo-code-offline}

A removed code is gone at once. When `onRemove` returns a promise that is rejected, it comes back with the reason.

### In a form

::example{id=promo-code-form}

`name` sends the text of the field, also when nobody pressed Apply. Check it again on the server.

## Decisions

- An accepted code is plain text. The field is gone until the code is removed; a form still gets it.
- One question at a time. While it waits, Enter and the button do nothing.
- A promise shows the circle for at least 350 ms, so a quick answer does not flash. An answer without a promise is shown at once.
- `normalize` makes a code of what is typed or pasted. By default it writes capitals and drops spaces.
- The line for the reason is always there, so nothing below moves when a short one appears.
- The amounts of one moment change from top to bottom, one after the other, and never before the answer is on the page.

## With other components

- [NumberStepper](/components/number-stepper/): Changes the basket, and with it the answer.
- [PriceRange](/components/price-range/): Earlier in the same shop.

## Styling Reference

### CSS Classes

- `.promo-code` - The root.
- `.promo-code__field`, `.promo-code__pill`, `.promo-code__skin` - The field, its shape and its surface.
- `.promo-code__icon`, `.promo-code__tag`, `.promo-code__tick` - The tag that turns into a tick.
- `.promo-code__invite`, `.promo-code__input`, `.promo-code__text` - The words of the closed pill, the text field, and the accepted code.
- `.promo-code__end`, `.promo-code__apply`, `.promo-code__arrow`, `.promo-code__circle`, `.promo-code__remove` - The buttons at the end.
- `.promo-code__note` - The reason.
- `.promo-code__summary`, `.promo-code__line`, `.promo-code__label`, `.promo-code__amount` - The amounts.
- `.promo-code__status` - What a screen reader hears.

### CSS Variables

- `--promo-code-background` - The pill.
- `--promo-code-accepted`, `--promo-code-accepted-foreground` - The pill with an accepted code, and its tick and discount.

### Data Attributes

- `[data-state="idle"]`, `[data-state="editing"]`, `[data-state="checking"]`, `[data-state="accepted"]` - On the root.
- `[data-note="refused"]`, `[data-note="waiting"]`, `[data-note="failed"]` - Which reason stands under the field.
- `[data-active]` - The pill changes its width.
- `[data-total]`, `[data-discount]` - On a line.
- `[data-disabled="true"]` - Disabled.
- `[data-slot]`: `promo-code`, `promo-code-field`, `promo-code-pill`, `promo-code-invite`, `promo-code-input`, `promo-code-text`, `promo-code-apply`, `promo-code-remove`, `promo-code-note`, `promo-code-summary`, `promo-code-line`, `promo-code-amount`, `promo-code-discount`, `promo-code-status`.

## API Reference

See the [full module API](/api/rivetjs/ui/promo-code/) for every named export and prop type.

### PromoCode

| Prop                           | Type                                            | Default           | Description                                                                                                        |
| ------------------------------ | ----------------------------------------------- | ----------------- | ------------------------------------------------------------------------------------------------------------------ |
| `onApply`                      | `(code) => PromoAnswer \| Promise<PromoAnswer>` | required          | Says whether a code is good                                                                                        |
| `onRemove`                     | `(code) => unknown`                             | -                 | The code was taken away, may return a promise                                                                      |
| `code`                         | `string \| Signal<string> \| () => string`      | -                 | The code the answer is about. A signal is written too                                                              |
| `answer`                       | `PromoAnswer \| null \| Signal \| accessor`     | -                 | What is known about it. A signal is written too                                                                    |
| `defaultCode`, `defaultAnswer` | `string`, `PromoAnswer`                         | -                 | The first ones, when nobody holds them                                                                             |
| `onStateChange`                | `(state) => void`                               | -                 | `"idle"`, `"editing"`, `"checking"`, `"accepted"`                                                                  |
| `normalize`                    | `(text: string) => string`                      | capitals          | Makes a code of what was typed                                                                                     |
| `maxLength`                    | `number`                                        | `24`              | Longest code                                                                                                       |
| `currency`, `locale`           | `string`                                        | `"USD"`, provider | ISO 4217 code, language of the amounts                                                                             |
| `name`                         | `string`                                        | -                 | Name in a form                                                                                                     |
| `isDisabled`                   | `boolean`                                       | `false`           | Nothing can be typed or taken away                                                                                 |
| `isSilent`                     | `boolean`                                       | `false`           | No ticks in the hand                                                                                               |
| `labels`                       | `Partial<PromoCodeLabels>`                      | English           | `add`, `placeholder`, `apply`, `remove`, `checking`, `accepted(code, amount)`, `removed`, `failed`, `removeFailed` |

### PromoCode.Line

| Prop        | Type      | Default  | Description                              |
| ----------- | --------- | -------- | ---------------------------------------- |
| `amount`    | `number`  | required | In the smallest unit                     |
| `zeroLabel` | `string`  | -        | In place of an amount of nothing: "Free" |
| `isTotal`   | `boolean` | `false`  | The last line: larger, under a rule      |

`PromoCode.Discount` has no props of its own: its words are `label` of the answer, or the code. For your own markup, use [`attachPromoCode`](https://cdk.rivetjs.severyn.pro/foundations/promo-code/).

## Accessibility

- The closed pill is the text field: Tab reaches it, typing opens it, and one tap opens the keyboard of a phone.
- Enter asks and does not send a form around it. Escape closes an open field.
- A refused code makes the field invalid. A waiting one does not. Both reasons describe the field.
- One live region says once that it is being checked, that it was accepted and what it takes off, or the reason.
- After Enter the focus is on the button that removes the code. Its ring shows for the keyboard only.
- Removed with the keyboard, the focus goes back to the field, which stays closed.
- With reduced motion nothing slides or rolls.

## Related Components

- [TextField](/components/text-field/): Any other text.
- [AnimatedNumber](/components/animated-number/): One amount that changes.
- [AmountInput](/components/amount-input/): An amount to type.
