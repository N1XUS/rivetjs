---
title: PaymentCard
description: "A bank card to throw around. Its number shows only when your app gives it, one tap copies a detail, and it can be frozen."
template: reference
status: experimental
related: [components/copy-button, components/transaction-row, components/slide-to-confirm, components/cell-switch]
---

Use it for a card that somebody owns: to look up its number, copy it into a shop, or stop it when the wallet is gone. For a field that takes a card number, use an [Input](/components/input/). The behaviour alone, for your own markup: [`@rivetjs/cdk/payment-card`](site:cdk/foundations/payment-card/).

## Usage

```tsx
import { PaymentCard } from "@rivetjs/ui/payment-card";
```

::example{id=payment-card-basic}

## Anatomy

```tsx
import { PaymentCard } from "@rivetjs/ui/payment-card";

export default () => (
  <PaymentCard label="Everyday" last4="2841" expiry="09/29" holder="Mia Laurent" onFreezeChange={(isFrozen) => console.log(isFrozen)}>
    <PaymentCard.Card>
      <PaymentCard.Front art={<PaymentCard.Art />}>
        <PaymentCard.Number />
      </PaymentCard.Front>
      <PaymentCard.Back>
        <PaymentCard.Detail field="number" />
        <PaymentCard.Detail field="holder" />
        <PaymentCard.Detail field="expiry" />
        <PaymentCard.Detail field="code" />
      </PaymentCard.Back>
    </PaymentCard.Card>
    <PaymentCard.Note />
    <PaymentCard.Actions>
      <PaymentCard.TurnButton />
      <PaymentCard.FreezeButton />
    </PaymentCard.Actions>
  </PaymentCard>
);
```

Without children the root draws `Card`, `Note` and `Actions`, and each of them draws what is in it here. Buttons of yours go into `Actions`, beside ours. The magnetic strip, the frost and the shade over the picture belong to the faces.

### Where the number is

The page never holds the number and the code before they are asked for. `onReveal` runs when the card turns to its back, and its promise resolves with `{ number, code }`. When the front lies still again, both are gone from the page, and the next turn asks again. So `onReveal` is the place for a passkey or a code of your bank. Without it the back shows the last four digits only.

`fetch` does not reject on a refusal of the server: throw when `response.ok` is false, or the card believes it.

## Examples

### Frozen

::example{id=payment-card-frozen}

### Card Settings

::example{id=payment-card-controls}

`isFrozen` takes a signal, so a switch elsewhere on the page and the button of the card are the same thing. A card that arrives frozen has its colours of ice from the server; the crystals are drawn when it can be seen. Without `art` the card has the accent colour.

### When the Bank Says No

::example{id=payment-card-failed}

A rejected `onReveal` stands where the number would be, and a press asks again. A rejected `onFreezeChange` is said under the card, and the card stays as it was: there is no frost before the bank has agreed.

### Custom Faces

::example{id=payment-card-custom-layout}

`Detail` takes one of the four fields, or a `name` and a `value` of yours. Its children stand in place of the value; the press still copies `value`.

### Custom Actions

::example{id=payment-card-custom-actions}

`usePaymentCard()` turns, freezes and copies from anywhere inside.

### Everyday Card

::example{id=payment-card-wallet}

## Customization

### Tailwind CSS

::example{id=payment-card-custom-styles}

### Global CSS

```css
@layer components {
  .payment-card {
    --payment-card-width: 300px;
    --payment-card-background: var(--foreground);
    --payment-card-foreground: var(--background);
  }

  .payment-card__title {
    @apply text-lg tracking-tight;
  }
}
```

The variables are set on the root, so give them to `.payment-card` itself, not to a parent.

## Decisions

- A throw counts by its speed: a fast one spins the card more than once. It always rests on a face.
- A press while it is turning sends it back from where it is.
- One tap copies a detail, and the line under the card says so for two seconds. A throw that starts on a detail copies nothing.
- The number is copied without spaces, because many shops refuse them.
- Buttons, links and fields of yours on a face keep their press. Anywhere else a press turns the card.
- A `Note` with your own children shows only them. What was copied or refused is still said to screen readers, and stands in `message()`.
- `onTurn` comes when the card has come to rest, not with the press.

## Styling Reference

### CSS Classes

- `.payment-card` - The root.
- `.payment-card__stage`, `.payment-card__body`, `.payment-card__face` - The room it turns in, the card and its two sides.
- `.payment-card__art`, `.payment-card__picture`, `.payment-card__scrim`, `.payment-card__frost` - Background of a side.
- `.payment-card__content`, `.payment-card__row`, `.payment-card__title`, `.payment-card__number`, `.payment-card__small`, `.payment-card__strip`, `.payment-card__foot` - What is printed.
- `.payment-card__detail`, `.payment-card__detail-name`, `.payment-card__detail-text`, `.payment-card__detail-icon`, `.payment-card__retry-icon` - A detail to copy.
- `.payment-card__note`, `.payment-card__actions`, `.payment-card__action`, `.payment-card__action-icon`, `.payment-card__action-label` - Under the card.

### CSS Variables

- `--payment-card-width` - The widest it gets.
- `--payment-card-background`, `--payment-card-foreground` - Without `art`.
- `--payment-card-frost` - Colour of the crystals.
- `--payment-card-radius` - Its corners.

### Data Attributes

- `[data-turned="true"]` - It shows its back, or is on the way.
- `[data-frozen="true"]` - Frozen.
- `[data-reveal="hidden"]`, `[data-reveal="loading"]`, `[data-reveal="shown"]`, `[data-reveal="failed"]` - The details.
- `[data-dragging]` - Under a finger.
- `[data-copy="copied"]`, `[data-copy="refused"]` - On a detail.
- `[data-slot]`: `payment-card`, `payment-card-stage`, `payment-card-front`, `payment-card-back`, `payment-card-number`, `payment-card-holder`, `payment-card-expiry`, `payment-card-code`, `payment-card-detail` (one of yours), `payment-card-note`, `payment-card-status`, `payment-card-actions`, `payment-card-turn`, `payment-card-freeze`.

## API Reference

See the [full module API](/api/rivetjs/ui/payment-card/) for every named export and prop type.

| Prop             | Type                                 | Default        | Description                                                                                                    |
| ---------------- | ------------------------------------ | -------------- | -------------------------------------------------------------------------------------------------------------- |
| `label`          | `string`                             | required       | Name of the card                                                                                               |
| `last4`          | `string`                             | required       | The last four digits                                                                                           |
| `expiry`         | `string`                             | required       | As it is printed, `09/29`                                                                                      |
| `holder`         | `string`                             | required       | Whose card it is                                                                                               |
| `art`            | `string`                             | -              | Address of the picture on it                                                                                   |
| `note`           | `string`                             | -              | Under the card at rest                                                                                         |
| `onReveal`       | `() => details \| Promise`           | -              | Hands over `{ number, code }`                                                                                  |
| `isFrozen`       | `boolean \| Signal \| () => boolean` | -              | Frozen. A signal is written too                                                                                |
| `defaultFrozen`  | `boolean`                            | `false`        | Frozen at first, when nobody holds it                                                                          |
| `onFreezeChange` | `(isFrozen: boolean) => unknown`     | -              | Freezes or unfreezes; may return a promise. Without it and `isFrozen` there is no button                       |
| `onTurn`         | `(isBack: boolean) => void`          | -              | It has come to rest on a side                                                                                  |
| `isSilent`       | `boolean`                            | `false`        | No ticks in the hand                                                                                           |
| `labels`         | `Partial<PaymentCardLabels>`         | English        | Every word, see below                                                                                          |
| `onRevealChange` | `(reveal) => void`                   | -              | `"hidden"`, `"loading"`, `"shown"`, `"failed"`: the details were asked for, came, did not come, are gone again |
| `groups`         | `readonly number[]`                  | `[4, 4, 4, 4]` | How the digits of the number stand together                                                                    |
| `codeLength`     | `number`                             | `3`            | Digits of the code                                                                                             |
| `children`       | `Content`                            | all parts      | The layout                                                                                                     |

The other props go to the root `div`.

### Parts

Each takes `class`, `style`, `ref` and the attributes of its element. A handler of yours runs before ours, and `event.preventDefault()` in a click or key handler keeps ours from running. Where a function is taken, it gets the state below.

| Part                       | `children`                                | Default                           |
| -------------------------- | ----------------------------------------- | --------------------------------- |
| `PaymentCard.Card`         | The two faces                             | `Front` and `Back`                |
| `PaymentCard.Front`        | `Content` or a function, over the picture | Name, sign, last digits, expiry   |
| `PaymentCard.Back`         | `Content` or a function, under the strip  | Four times `Detail`               |
| `PaymentCard.Art`          | Your picture or drawing                   | The picture of `art`              |
| `PaymentCard.Number`       | On the front                              | The last four digits              |
| `PaymentCard.Detail`       | `Content` or a function, for the value    | The value                         |
| `PaymentCard.Note`         | `Content` or a function                   | `note`, and what just happened    |
| `PaymentCard.Actions`      | `Content` or a function                   | `TurnButton`, `FreezeButton`      |
| `PaymentCard.TurnButton`   | `Content` or a function                   | An arrow, and "Details" / "Front" |
| `PaymentCard.FreezeButton` | `Content` or a function                   | A flake, "Freeze" / "Unfreeze"    |

| Prop            | Of              | Type                                         | Default | Description                                       |
| --------------- | --------------- | -------------------------------------------- | ------- | ------------------------------------------------- |
| `art`           | `Front`, `Back` | `Content`                                    | `Art`   | Under the words. It loses its colour in the frost |
| `field`         | `Detail`        | `"number" \| "holder" \| "expiry" \| "code"` | -       | One of the four the card knows                    |
| `name`, `value` | `Detail`        | `string`                                     | -       | One of yours, and what a press copies             |

### usePaymentCard

The state a function child gets, and a component of yours inside.

| State or action          | Type                                           | Description                                                                    |
| ------------------------ | ---------------------------------------------- | ------------------------------------------------------------------------------ |
| `isBack()`               | `boolean`                                      | It shows its back, or is on its way there                                      |
| `reveal()`               | `"hidden" \| "loading" \| "shown" \| "failed"` | The details                                                                    |
| `details()`              | `{ number, code } \| null`                     | What `onReveal` gave, until the front lies still again                         |
| `isFrozen()`, `isBusy()` | `boolean`                                      | Frozen; the bank is asked                                                      |
| `message()`              | `string`                                       | What just happened, for two seconds                                            |
| `turn(isBack?)`          |                                                | To a side, or to the other one                                                 |
| `freeze()`               |                                                | Freezes it, or unfreezes it                                                    |
| `copy(field)`            |                                                | Copies a detail and says so. The number and the code only while they are shown |

### Labels

| Label                                | Default                                                                          |
| ------------------------------------ | -------------------------------------------------------------------------------- |
| `details`, `front`                   | "Details", "Front"                                                               |
| `freeze`, `unfreeze`                 | "Freeze", "Unfreeze"                                                             |
| `frozen`                             | "Frozen. Nobody can pay with it."                                                |
| `unfrozen`                           | "Card is active", said when it works again                                       |
| `number`, `holder`, `expiry`, `code` | "Card number", "Name", "Valid to", "Code"                                        |
| `copy(name, value)`                  | "Copy valid to, 09/29"                                                           |
| `copied(name)`, `notCopied`          | "Name copied", "Couldn’t copy. Try again."                                       |
| `revealed`, `notRevealed`            | "Card details shown", "No details. Try again"                                    |
| `notFrozen`, `notUnfrozen`           | "Couldn’t freeze the card. Try again.", "Couldn’t unfreeze the card. Try again." |

## Accessibility

- The Details button does what a throw does. The side that looks away is hidden from the keyboard and from screen readers.
- Every detail is a button with its value in the name: "Copy valid to, 09/29". The details, a copy and a refusal are each said once.
- Text on the card cannot be selected, because a finger there turns it. The buttons copy instead.
- With reduced motion the sides change at once, and the frost is there without growing.

## Related Components

- [CopyButton](/components/copy-button/): Copies any text.
- [TransactionRow](/components/transaction-row/): What was paid with it.
- [CellSwitch](/components/cell-switch/): Freezing as a row among other settings.
- [SlideToConfirm](/components/slide-to-confirm/): To cancel the card for good.
