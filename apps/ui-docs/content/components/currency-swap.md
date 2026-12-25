---
title: CurrencySwap
description: "An amount in two currencies. Type in either line, turn it around, and the two sides really change places."
template: reference
status: experimental
related: [components/amount-input, components/slide-to-confirm, components/animated-number, components/number-field]
---

Use it to exchange money, or to show a price in another currency. Both lines are fields: people know either what they have or what they need.

## Usage

::example{id=currency-swap-rates}

## Anatomy

```tsx
import { CurrencySwap } from "@rivetjs/ui/currency-swap";

export default () => (
  <CurrencySwap defaultValue={{ from: "EUR", to: "USD", amount: 25000 }} currencies={["EUR", "USD", "GBP"]} rate={(from, to) => (from === to ? 1 : 1.086)} />
);
```

The rate is yours: `rate(from, to)` says how much of `to` one `from` is, and it is asked again whenever something changes. Amounts are whole numbers of the smallest unit, `25000` is €250.00.

## Examples

### Your own picker

::example{id=currency-swap-pairs}

Without `currencies` there are no buttons below. `value` takes a signal: write to it from a list, a [Select](/components/select/) or a search. When the two currencies only change places, the sides do too.

### Exchange and confirm

::example{id=currency-swap-confirm}

`onChange` gets the value and the amount that is received. With `holdFor` a ring counts the seconds a rate is held, and `onExpire` gets a new one. When its promise is rejected, the line says so and a press tries again.

## Decisions

- The line that was typed in stays exact, the other one follows. After a swap each currency keeps its amount.
- A press on the currency that is paid turns the two around. Nobody can choose the same one twice.
- After a swap the sides move first, then the rate. With a new currency the letters change first, then the amount, then the rate.
- A second press half way turns the sides around where they are.
- Rates have four decimals, below a tenth five, from a thousand on two.

## With other components

- [SlideToConfirm](/components/slide-to-confirm/): The step after it. Write the amount into its label.
- [AmountInput](/components/amount-input/): For an amount in one currency, with a keypad.
- [Card](/components/card/): The space around it. On another background set `--currency-swap-background`.

## Styling Reference

### CSS Classes

- `.currency-swap` - The root.
- `.currency-swap__sides`, `.currency-swap__side` - The two sides.
- `.currency-swap__label`, `.currency-swap__currency`, `.currency-swap__coin`, `.currency-swap__symbol`, `.currency-swap__code` - Words and currency of a side.
- `.currency-swap__figure`, `.currency-swap__amount`, `.currency-swap__field` - The amount and the field over it.
- `.currency-swap__turn` - The button between the sides.
- `.currency-swap__rate`, `.currency-swap__words`, `.currency-swap__quote`, `.currency-swap__number`, `.currency-swap__unit`, `.currency-swap__line` - The rate and its line.
- `.currency-swap__hold`, `.currency-swap__ring`, `.currency-swap__time`, `.currency-swap__retry` - The countdown.
- `.currency-swap__picks`, `.currency-swap__pick` - The currencies.

### CSS Variables

- `--currency-swap-gap` - Between the two sides.
- `--currency-swap-size` - Font size of the amounts. Long ones get smaller.
- `--currency-swap-side` - Colour of a side.
- `--currency-swap-background` - What is behind it: the ring around the button has this colour.

### Data Attributes

- `[data-role="pay"]`, `[data-role="get"]` - On a side.
- `[data-over="front"]`, `[data-over="back"]` - On a side while the two change places.
- `[data-state="held"]`, `[data-state="loading"]`, `[data-state="failed"]` - On the countdown.
- `[data-disabled="true"]` - Disabled.
- `[data-slot]`: `currency-swap`, `currency-swap-side`, `currency-swap-amount`, `currency-swap-field`, `currency-swap-turn`, `currency-swap-rate`, `currency-swap-hold`, `currency-swap-retry`, `currency-swap-pick`, `currency-swap-status`.

## API Reference

See the [full module API](/api/rivetjs/ui/currency-swap/) for every named export and prop type.

| Prop           | Type                                                     | Default        | Description                                                               |
| -------------- | -------------------------------------------------------- | -------------- | ------------------------------------------------------------------------- |
| `rate`         | `(from: string, to: string) => number`                   | required       | How much of `to` one `from` is                                            |
| `value`        | `CurrencySwapValue \| Signal \| () => CurrencySwapValue` | -              | `{ from, to, amount }`; `amount` is what is paid. A signal is written too |
| `defaultValue` | `CurrencySwapValue`                                      | 100 EUR to USD | The first value, when nobody holds it                                     |
| `onChange`     | `(value: CurrencySwapValue, received: number) => void`   | -              | Typed, turned around or another currency                                  |
| `currencies`   | `readonly string[]`                                      | -              | Buttons for the currency that is received                                 |
| `trend`        | `(from: string, to: string) => readonly number[]`        | -              | Values for the small line, oldest first. A new pair bends the line        |
| `holdFor`      | `number`                                                 | -              | Seconds a rate is held                                                    |
| `onExpire`     | `() => unknown`                                          | -              | The time is over. May return a promise                                    |
| `locale`       | `string`                                                 | provider       | Language of the numbers                                                   |
| `maxLength`    | `number`                                                 | `9`            | Digits before the decimal sign                                            |
| `isDisabled`   | `boolean`                                                | `false`        | Nothing can be changed                                                    |
| `isSilent`     | `boolean`                                                | `false`        | No ticks in the hand                                                      |
| `labels`       | `Partial<CurrencySwapLabels>`                            | English        | `pay`, `get`, `swap`, `currencies`, `held(seconds)`, `loading`, `failed`  |

The other props go to the root `div`. For your own markup, use [`attachCurrencySwap`](https://cdk.rivetjs.severyn.pro/foundations/currency-swap/).

## Accessibility

- Both lines are text fields. Their names say the side and the currency in words, "You pay, Euro", and change with the sides.
- After a swap the page has the order that people see, so the keyboard goes from the top line to the bottom one. A field that has focus keeps it.
- A live region says both amounts after a swap or a new currency. The countdown is not read out, a failed one is.
- The countdown runs only while it can be seen.
- With reduced motion the sides change places at once, and the ring goes in steps of a second.

## Related Components

- [NumberField](/components/number-field/): One number among other fields.
- [AnimatedNumber](/components/animated-number/): A number that only shows.
