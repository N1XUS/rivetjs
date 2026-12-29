---
title: PromoCode
description: "A promo code that is typed, checked and accepted in one pill, and rolls the discount down to the total."
template: reference
status: experimental
related: [components/price-range, components/text-field, components/animated-number, components/amount-input]
---

Use it in a basket or a checkout. It asks your app whether a code is good and shows the answer in the place where the code was typed. The behaviour alone, for your own markup: [`@rivetjs/cdk/promo-code`](site:cdk/foundations/promo-code/).

## Usage

```tsx
import { PromoCode } from "@rivetjs/ui/promo-code";
```

::example{id=promo-code-basic}

## Anatomy

```tsx
import { PromoCode, type PromoAnswer } from "@rivetjs/ui/promo-code";

const check = async (code: string): Promise<PromoAnswer> => {
  const response = await fetch(`/codes/${encodeURIComponent(code)}`);
  return response.json();
};

export default () => (
  <PromoCode currency="EUR" onApply={check}>
    <PromoCode.Offer code="SPRING10" />
    <PromoCode.Field>
      <PromoCode.Pill>
        <PromoCode.Icon />
        <PromoCode.Invite />
        <PromoCode.Input />
        <PromoCode.End>
          <PromoCode.Apply />
          <PromoCode.Remove />
        </PromoCode.End>
      </PromoCode.Pill>
      <PromoCode.Note />
    </PromoCode.Field>
    <PromoCode.Summary>
      <PromoCode.Line amount={11800}>3 products</PromoCode.Line>
      <PromoCode.Discount>
        <PromoCode.DiscountName />
        <PromoCode.DiscountAmount />
      </PromoCode.Discount>
      <PromoCode.Line amount={11800} isTotal>
        Total
      </PromoCode.Line>
    </PromoCode.Summary>
  </PromoCode>
);
```

Without children the root draws `Field`, and `Field`, `Pill`, `End` and `Discount` draw what is in them here. `Offer` and `Summary` are there only when you write them. `Note` can stand anywhere in the root.

`onApply` returns an answer or a promise of one:

| Answer                                    | Shows                                                        |
| ----------------------------------------- | ------------------------------------------------------------ |
| `{ status: "accepted", amount?, label? }` | The pill closes around the code, the discount row slides out |
| `{ status: "refused", reason }`           | The reason in red. The code stays, ready to be corrected     |
| `{ status: "waiting", reason }`           | What is missing. The code is good, only not yet              |
| A rejected promise                        | `labels.failed`. The code stays and can be sent again        |

`amount` is what the code takes off, in the smallest unit: `1000` is €10. The amounts of the lines are yours: keep the answer in a signal and work them out from it.

## Examples

### Disabled

::example{id=promo-code-disabled}

What you say through `code` and `answer` is still shown.

### Controlled

::example{id=promo-code-controlled}

`code` and `answer` take signals. The component writes them too, so set both in one `batch`.

### Offers

::example{id=promo-code-offers}

`Offer` works from every state. While a code is being asked about, it does nothing.

### Another Format

::example{id=promo-code-gift-card}

### Languages

::example{id=promo-code-languages}

### Custom Note

::example{id=promo-code-custom-note}

### Custom Layout

::example{id=promo-code-custom-layout}

`usePromoCode()` reads the state and applies or removes a code from anywhere inside.

### A Bill with a Total

::example{id=promo-code-bill}

### A Code That Waits

::example{id=promo-code-waiting}

Here `answer` is computed from the basket, so a code that waited starts to work without being sent again, and stops when a product is taken out.

### When No Answer Comes

::example{id=promo-code-offline}

A removed code is gone at once. When `onRemove` returns a promise that is rejected, it comes back with the reason.

### In a Form

::example{id=promo-code-form}

`name` sends the text of the field, also when nobody pressed Apply. Check it again on the server.

## Customization

### Tailwind CSS

::example{id=promo-code-custom-styles}

### Global CSS

```css
@layer components {
  .promo-code {
    --promo-code-background: var(--surface-secondary);
    --promo-code-accepted: var(--accent-soft);
  }

  .promo-code__offer {
    @apply rounded-lg;
  }
}
```

The variables are set on the root, so give them to `.promo-code` itself, not to a parent.

## Decisions

- An accepted code is plain text. The field is gone until the code is removed; a form still gets it.
- One question at a time. While it waits, Enter and the button do nothing.
- A promise shows the circle for at least 350 ms, so a quick answer does not flash. An answer without a promise is shown at once.
- An offered code takes the place of an accepted one. When no answer comes, the accepted one comes back.
- Focus goes into the field after a refusal only when the code was typed there. After an `Offer` it stays on the button.
- While the discount row fades out, `name()` and `off()` still give the last discount.
- `isSilent` turns off the short vibration of an accepted and a refused code.
- `normalize` makes a code of what is typed or pasted. By default it writes capitals and drops spaces.
- The line for the reason is always there, so nothing below moves when a short one appears.
- The amounts of one moment change from top to bottom, one after the other, and never before the answer is on the page.

## Styling Reference

### CSS Classes

- `.promo-code` - The root.
- `.promo-code__field`, `.promo-code__pill`, `.promo-code__skin` - The field, its shape and its surface.
- `.promo-code__icon`, `.promo-code__tag`, `.promo-code__tick` - The tag that turns into a tick.
- `.promo-code__invite`, `.promo-code__input`, `.promo-code__text` - The words of the closed pill, the text field, and the accepted code.
- `.promo-code__end`, `.promo-code__apply`, `.promo-code__arrow`, `.promo-code__word`, `.promo-code__circle`, `.promo-code__remove` - The buttons at the end.
- `.promo-code__note` - The reason.
- `.promo-code__offer` - A code to press on.
- `.promo-code__summary`, `.promo-code__line`, `.promo-code__label`, `.promo-code__amount`, `.promo-code__old` - The amounts, and one that is struck through.
- `.promo-code__status` - What a screen reader hears.

### CSS Variables

- `--promo-code-background` - The pill.
- `--promo-code-accepted`, `--promo-code-accepted-foreground` - The pill with an accepted code, and its tick and discount.

- `--promo-code-end` - Room for the button at the end of the pill. Measured when the state changes.

### Data Attributes

- `[data-state="idle"]`, `[data-state="editing"]`, `[data-state="checking"]`, `[data-state="accepted"]` - On the root.
- `[data-note="refused"]`, `[data-note="waiting"]`, `[data-note="failed"]` - Which reason stands under the field.
- `[data-active]` - The pill changes its width.
- `[data-total]`, `[data-discount]` - On a line.
- `[data-applied]` - On an offer whose code is accepted.
- `[data-disabled="true"]` - Disabled.
- `[data-slot]`: `promo-code`, `promo-code-field`, `promo-code-pill`, `promo-code-invite`, `promo-code-input`, `promo-code-text`, `promo-code-apply`, `promo-code-remove`, `promo-code-note`, `promo-code-offer`, `promo-code-summary`, `promo-code-line`, `promo-code-amount`, `promo-code-discount`, `promo-code-status`.

## API Reference

See the [full module API](/api/rivetjs/ui/promo-code/) for every named export and prop type.

### PromoCode

| Prop                           | Type                                            | Default           | Description                                           |
| ------------------------------ | ----------------------------------------------- | ----------------- | ----------------------------------------------------- |
| `onApply`                      | `(code) => PromoAnswer \| Promise<PromoAnswer>` | required          | Says whether a code is good                           |
| `onRemove`                     | `(code) => unknown`                             | -                 | The code was taken away, may return a promise         |
| `code`                         | `string \| Signal<string> \| () => string`      | -                 | The code the answer is about. A signal is written too |
| `answer`                       | `PromoAnswer \| null \| Signal \| accessor`     | -                 | What is known about it. A signal is written too       |
| `defaultCode`, `defaultAnswer` | `string`, `PromoAnswer`                         | -                 | The first ones, when nobody holds them                |
| `onStateChange`                | `(state) => void`                               | -                 | `"idle"`, `"editing"`, `"checking"`, `"accepted"`     |
| `normalize`                    | `(text: string) => string`                      | capitals          | Makes a code of what was typed                        |
| `maxLength`                    | `number`                                        | `24`              | Longest code                                          |
| `currency`, `locale`           | `string`                                        | `"USD"`, provider | ISO 4217 code, language of the amounts                |
| `name`                         | `string`                                        | -                 | Name in a form                                        |
| `isDisabled`                   | `boolean`                                       | `false`           | Nothing can be typed or taken away                    |
| `isSilent`                     | `boolean`                                       | `false`           | No ticks in the hand                                  |
| `labels`                       | `Partial<PromoCodeLabels>`                      | English           | Every word, see below                                 |
| `children`                     | `Content`                                       | `Field`           | The layout                                            |

The other props go to the root `div`.

### Parts

Each takes `class`, `style`, `ref` and the attributes of its element. A handler of yours runs before ours, and `event.preventDefault()` in a click or key handler keeps ours from running.

| Part                                  | `children`                                                                           | Default                             |
| ------------------------------------- | ------------------------------------------------------------------------------------ | ----------------------------------- |
| `PromoCode.Field`                     | `Content`                                                                            | `Pill` and `Note`                   |
| `PromoCode.Pill`                      | `Icon`, `Invite`, `Input` and `End`, directly in it                                  | All four                            |
| `PromoCode.Icon`                      | `Content`, or a function of `{ state() }`                                            | A ticket that turns into a check    |
| `PromoCode.Invite`                    | `Content`                                                                            | `labels.add`                        |
| `PromoCode.Input`                     | None. Takes the attributes of `input`                                                | -                                   |
| `PromoCode.End`                       | `Content`                                                                            | `Apply` and `Remove`                |
| `PromoCode.Apply`, `PromoCode.Remove` | `Content`                                                                            | An arrow, a cross                   |
| `PromoCode.Note`                      | `Content`, or a function of the state below                                          | The reason                          |
| `PromoCode.Offer`                     | `Content`, or a function of `{ code(), isApplied(), isChecking() }`. It needs `code` | `labels.offer`                      |
| `PromoCode.Summary`                   | `Line` and `Discount`                                                                | -                                   |
| `PromoCode.Line`                      | The label                                                                            | -                                   |
| `PromoCode.Discount`                  | `Content`, or a function of the state below                                          | `DiscountName` and `DiscountAmount` |
| `PromoCode.DiscountName`              | `Content`                                                                            | `label` of the answer, or the code  |
| `PromoCode.DiscountAmount`            | None, its digits roll                                                                | -                                   |

| State of `Note`     | Type                                         | Description                |
| ------------------- | -------------------------------------------- | -------------------------- |
| `kind()`            | `"refused" \| "waiting" \| "failed" \| null` | Why the code does not work |
| `reason()`          | `string`                                     | The words under the field  |
| `defaultChildren()` | `Content`                                    | What we draw               |

| State of `Discount` | Type      | Description                       |
| ------------------- | --------- | --------------------------------- |
| `name()`, `off()`   | `string`  | The name and the formatted amount |
| `remove()`          |           | Takes the code away               |
| `defaultChildren()` | `Content` | What we draw                      |

### PromoCode.Line

| Prop        | Type      | Default  | Description                                 |
| ----------- | --------- | -------- | ------------------------------------------- |
| `amount`    | `number`  | required | In the smallest unit                        |
| `oldAmount` | `number`  | -        | The amount before, struck through beside it |
| `zeroLabel` | `string`  | -        | In place of an amount of nothing: "Free"    |
| `isTotal`   | `boolean` | `false`  | The last line: larger, under a rule         |

### usePromoCode

For a component of yours inside.

| State or action      | Type                            | Description                                         |
| -------------------- | ------------------------------- | --------------------------------------------------- |
| `state()`            | `PromoState`                    | `"idle"`, `"editing"`, `"checking"` or `"accepted"` |
| `code()`, `answer()` | `string`, `PromoAnswer \| null` | The code and what is known about it                 |
| `open()`             |                                 | Opens the pill, with the cursor in the field        |
| `apply(code?)`       |                                 | Asks about this code, or about the one in the field |
| `remove()`           |                                 | Takes the accepted code away                        |

### Labels

| Label                    | Default                                        |
| ------------------------ | ---------------------------------------------- |
| `add`                    | "Add a promo code"                             |
| `placeholder`            | "Code"                                         |
| `apply`                  | "Apply"                                        |
| `remove`                 | "Remove the code"                              |
| `offer(code)`            | "Use SPRING10"                                 |
| `checking`               | "Checking the code"                            |
| `accepted(code, amount)` | "SPRING10 accepted, €10.00 less"               |
| `removed`                | "Code removed"                                 |
| `failed`                 | "No connection. Your code is kept, try again." |
| `removeFailed`           | "The code could not be removed. Try again."    |

## Accessibility

- The closed pill is the text field: Tab reaches it, typing opens it, and one tap opens the keyboard of a phone.
- Enter asks and does not send a form around it. Escape closes an open field.
- A refused code makes the field invalid. A waiting one does not. Both reasons describe the field.
- One live region says once that it is being checked, that it was accepted and what it takes off, or the reason.
- After Enter the focus is on the button that removes the code. Its ring shows for the keyboard only.
- Removed with the keyboard, the focus goes back to the field, which stays closed.
- With reduced motion nothing slides or rolls.

## Related Components

- [NumberStepper](/components/number-stepper/): Changes the basket, and with it the answer.
- [PriceRange](/components/price-range/): Earlier in the same shop.
- [TextField](/components/text-field/): Any other text.
- [AnimatedNumber](/components/animated-number/): One amount that changes.
- [AmountInput](/components/amount-input/): An amount to type.
