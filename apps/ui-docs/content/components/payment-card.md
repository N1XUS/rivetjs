---
title: PaymentCard
description: "A bank card to throw around. Its number shows only when your app gives it, one tap copies a detail, and it can be frozen."
template: reference
status: experimental
related: [components/copy-button, components/transaction-row, components/slide-to-confirm, components/cell-switch]
---

Use it for a card that somebody owns: to look up its number, copy it into a shop, or stop it when the wallet is gone. For a field that takes a card number, use an [Input](/components/input/).

## Usage

::example{id=payment-card-wallet}

## Anatomy

```tsx
import { PaymentCard } from "@rivetjs/ui/payment-card";

export default () => (
  <PaymentCard
    label="Everyday"
    last4="2841"
    expiry="09/29"
    holder="Mia Laurent"
    onReveal={() => fetch("/cards/2841/details").then((response) => response.json())}
    onFreezeChange={(isFrozen) => fetch("/cards/2841", { method: "PATCH", body: JSON.stringify({ isFrozen }) })}
  />
);
```

Drag the card, throw it, tap it, or press Details. Nothing else has to be wired: what turns it, copies from it and freezes it is inside.

## Where the number is

The page never holds the number and the code before they are asked for. `onReveal` runs when the card turns to its back, and its promise resolves with `{ number, code }`. When the front lies still again, both are gone from the page, and the next turn asks again. So `onReveal` is the place for a passkey or a code of your bank. Without it the back shows the last four digits only.

`fetch` does not reject on a refusal of the server: throw when `response.ok` is false, or the card believes it.

## Examples

### When the bank says no

::example{id=payment-card-failed}

A rejected `onReveal` stands where the number would be, and a press asks again. A rejected `onFreezeChange` is said under the card, and the card stays as it was: there is no frost before the bank has agreed.

### Card settings

::example{id=payment-card-controls}

`isFrozen` takes a signal, so a switch elsewhere on the page and the button of the card are the same thing. A card that arrives frozen has its colours of ice from the server; the crystals are drawn when it can be seen. Without `art` the card has the accent colour.

## Decisions

- A throw counts by its speed: a fast one spins the card more than once. It always rests on a face.
- A press while it is turning sends it back from where it is.
- One tap copies a detail, and the line under the card says so for two seconds. A throw that starts on a detail copies nothing.
- The number is copied without spaces, because many shops refuse them.

## With other components

- [CellSwitch](/components/cell-switch/): Freezing as a row among other settings.
- [RulerSlider](/components/ruler-slider/): A limit for the month.
- [TransactionRow](/components/transaction-row/): What was paid with it.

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
- `[data-slot]`: `payment-card`, `payment-card-stage`, `payment-card-front`, `payment-card-back`, `payment-card-number`, `payment-card-holder`, `payment-card-expiry`, `payment-card-code`, `payment-card-note`, `payment-card-status`, `payment-card-actions`, `payment-card-turn`, `payment-card-freeze`.

## API Reference

See the [full module API](/api/rivetjs/ui/payment-card/) for every named export and prop type.

| Prop             | Type                               | Default  | Description                                                                              |
| ---------------- | ---------------------------------- | -------- | ---------------------------------------------------------------------------------------- |
| `label`          | `string`                           | required | Name of the card                                                                         |
| `last4`          | `string`                           | required | The last four digits                                                                     |
| `expiry`         | `string`                           | required | As it is printed, `09/29`                                                                |
| `holder`         | `string`                           | required | Whose card it is                                                                         |
| `art`            | `string`                           | -        | Address of the picture on it                                                             |
| `note`           | `string`                           | -        | Under the card at rest                                                                   |
| `onReveal`       | `() => details \| Promise`         | -        | Hands over `{ number, code }`                                                            |
| `isFrozen`       | `boolean \| Signal \| () => boolean` | -        | Frozen. A signal is written too                                                          |
| `defaultFrozen`  | `boolean`                          | `false`  | Frozen at first, when nobody holds it                                                    |
| `onFreezeChange` | `(isFrozen: boolean) => unknown`   | -        | Freezes or unfreezes; may return a promise. Without it and `isFrozen` there is no button |
| `onTurn`         | `(isBack: boolean) => void`        | -        | It has come to rest on a side                                                            |
| `isSilent`       | `boolean`                          | `false`  | No ticks in the hand                                                                     |
| `labels`         | `Partial<PaymentCardLabels>`       | English  | Every word                                                                               |
| `children`       | `Content`                          | -        | More buttons beside Details and Freeze                                                   |
| `class`          | `string`                           | -        | On the root                                                                              |

The other props go to the root `div`. For your own markup, use [`attachPaymentCard`](https://cdk.rivetjs.severyn.pro/foundations/payment-card/).

## Accessibility

- The Details button does what a throw does. The side that looks away is hidden from the keyboard and from screen readers.
- Every detail is a button with its value in the name: "Copy valid to, 09/29". The details, a copy and a refusal are each said once.
- Text on the card cannot be selected, because a finger there turns it. The buttons copy instead.
- With reduced motion the sides change at once, and the frost is there without growing.

## Related Components

- [CopyButton](/components/copy-button/): Copies any text.
- [SlideToConfirm](/components/slide-to-confirm/): To cancel the card for good.
