---
title: CurrencySwap
description: "An amount in two currencies. Type in either line, turn it around, and the two sides really change places."
template: reference
status: experimental
related: [components/amount-input, components/slide-to-confirm, components/animated-number, components/number-field]
---

Use it to exchange money, or to show a price in another currency. Both lines are fields: people know either what they have or what they need. The behaviour alone, for your own markup: [`@rivetjs/cdk/currency-swap`](site:cdk/foundations/currency-swap/).

## Usage

```tsx
import { CurrencySwap } from "@rivetjs/ui/currency-swap";
```

::example{id=currency-swap-basic}

## Anatomy

```tsx
<CurrencySwap currencies={["EUR", "USD"]} holdFor={20} rate={rate} trend={trend}>
  <CurrencySwap.Sides>
    <CurrencySwap.Side role="pay">
      <CurrencySwap.SideLabel />
      <CurrencySwap.Currency>
        <CurrencySwap.Coin />
      </CurrencySwap.Currency>
      <CurrencySwap.Amount />
    </CurrencySwap.Side>
    <CurrencySwap.Turn />
    <CurrencySwap.Side role="get" />
  </CurrencySwap.Sides>
  <CurrencySwap.Rate>
    <CurrencySwap.Quote />
    <CurrencySwap.Hold />
    <CurrencySwap.Trend />
  </CurrencySwap.Rate>
  <CurrencySwap.Picks>
    <CurrencySwap.Pick currency="USD" />
  </CurrencySwap.Picks>
</CurrencySwap>
```

Without children there are both sides and the rate, the buttons when `currencies` are given, the countdown with `holdFor` and the line with `trend`.

The rate is yours: `rate(from, to)` says how much of `to` one `from` is, and it is asked again whenever something changes. Amounts are whole numbers of the smallest unit, `25000` is €250.00.

## Examples

### A rate that is held

::example{id=currency-swap-rates}

With `holdFor` a ring counts the seconds a rate is held, and `onExpire` gets a new one. When its promise is rejected, the line says so and a press tries again.

### Disabled

::example{id=currency-swap-disabled}

### Controlled

::example{id=currency-swap-pairs}

`value` takes a signal: write to it from a list or a search. When the two currencies only change places, the sides do too.

### Another language

::example{id=currency-swap-languages}

### Custom Side

::example{id=currency-swap-custom-side}

A side keeps its currency and changes its role, so what you draw reads `role()` and `currency()`.

### Custom Currency

::example{id=currency-swap-custom-currency}

`pick(currency)` of a side changes the currency there, and the other side keeps its amount. What is on the coin changes while it stands on its edge.

### Custom Layout

::example{id=currency-swap-custom-layout}

`useCurrencySwap` gives a component of yours the value, the rate and how long it is held.

### Exchange and confirm

::example{id=currency-swap-confirm}

`onChange` gets the value and the amount that is received.

## Customization

### Tailwind CSS

::example{id=currency-swap-custom-styles}

### Global CSS

```css
@layer components {
  .currency-swap {
    --currency-swap-gap: 4px;
    --currency-swap-size: 28px;
  }

  .currency-swap__side {
    @apply rounded-xl;
  }
}
```

The variables are set on the root, so give them to `.currency-swap` itself, not to a parent.

## Decisions

- The line that was typed in stays exact, the other one follows. After a swap each currency keeps its amount.
- A press on the currency that is paid turns the two around. Nobody can choose the same one twice.
- After a swap the sides move first, then the rate. With a new currency the letters change first, then the amount, then the rate.
- A second press half way turns the sides around where they are.
- Rates have four decimals, below a tenth five, from a thousand on two.
- A field that has focus is not moved in the page: the new order follows with the next swap.
- `isSilent` turns off the ticks in the hand, which only a phone has.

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
- `[data-slot]`: `currency-swap`, `currency-swap-sides`, `currency-swap-side`, `currency-swap-amount`, `currency-swap-field`, `currency-swap-turn`, `currency-swap-rate`, `currency-swap-hold`, `currency-swap-retry`, `currency-swap-picks`, `currency-swap-pick`, `currency-swap-status`.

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
| `onHoldChange` | `(state: "held" \| "loading" \| "failed") => void`       | -              | The rate ran out, a new one is there, or there is none                    |
| `locale`       | `string`                                                 | provider       | Language of the numbers                                                   |
| `maxLength`    | `number`                                                 | `9`            | Digits before the decimal sign                                            |
| `isDisabled`   | `boolean`                                                | `false`        | Nothing can be changed                                                    |
| `isSilent`     | `boolean`                                                | `false`        | No ticks in the hand                                                      |
| `labels`       | `Partial<CurrencySwapLabels>`                            | English        | Every word, see below                                                     |
| `children`     | `Content`                                                | the parts      | The layout                                                                |

The other props go to the root `div`.

### Parts

Each takes `class`, `style`, `ref` and the attributes of its element.

| Part                     | `children`                                                                                            | Default                           |
| ------------------------ | ----------------------------------------------------------------------------------------------------- | --------------------------------- |
| `CurrencySwap.Sides`     | `Content`: a `Side` for what is paid, then one for what is received. Elements of yours go into a side | Both, and `Turn`                  |
| `CurrencySwap.Side`      | `Content`, or a function of the state below. It needs `role`, `"pay"` or `"get"`                      | `SideLabel`, `Currency`, `Amount` |
| `CurrencySwap.SideLabel` | `Content`                                                                                             | `labels.pay` or `labels.get`      |
| `CurrencySwap.Currency`  | `Content`. Without it a screen reader skips the part, because the field says the currency             | `Coin` and the letters            |
| `CurrencySwap.Coin`      | `Content`, or `(currency) => Content`                                                                 | The symbol                        |
| `CurrencySwap.Amount`    | None, the swap writes it                                                                              |                                   |
| `CurrencySwap.Turn`      | `Content`. An `svg` turns with every swap                                                             | Two arrows                        |
| `CurrencySwap.Rate`      | `Content`                                                                                             | `Quote`, `Hold`, `Trend`          |
| `CurrencySwap.Quote`     | `Content`, or `({ rate(), text() }) => Content`                                                       | "1 EUR = 1.0860 USD"              |
| `CurrencySwap.Hold`      | None. It needs `holdFor`                                                                              |                                   |
| `CurrencySwap.Trend`     | None. It needs `trend`                                                                                |                                   |
| `CurrencySwap.Picks`     | `Content`                                                                                             | A `Pick` for each of `currencies` |
| `CurrencySwap.Pick`      | `Content`. It needs `currency`                                                                        | The code                          |

| State of a side      | Type               | Description                                            |
| -------------------- | ------------------ | ------------------------------------------------------ |
| `role()`             | `"pay" \| "get"`   | Changes with every swap                                |
| `currency()`         | `string`           |                                                        |
| `amount()`, `text()` | `number`, `string` | In the smallest unit, and as it is written             |
| `setAmount(amount)`  |                    | Like typing it. The other side follows                 |
| `pick(currency)`     |                    | Another currency here. The other side keeps its amount |
| `defaultChildren()`  | `Content`          | Our drawing                                            |

### useCurrencySwap

For a component of yours inside.

| State or action               | Type                                        | Description                                              |
| ----------------------------- | ------------------------------------------- | -------------------------------------------------------- |
| `value()`, `received()`       | `CurrencySwapValue`, `number`               | What is paid, and what comes out                         |
| `rate()`                      | `number`                                    | How much of `to` one `from` is                           |
| `swap()`                      |                                             | Turns the two around                                     |
| `pick(currency, role?)`       |                                             | `role` is `"get"` if you leave it out                    |
| `setAmount(amount, role?)`    |                                             | `role` is `"pay"` if you leave it out                    |
| `hold.state()`, `hold.left()` | `"held" \| "loading" \| "failed"`, `number` | With `holdFor`: the state, and the seconds that are left |
| `hold.renew()`                |                                             | Asks for a new rate now                                  |

### Labels

| Label                | Default                                        |
| -------------------- | ---------------------------------------------- |
| `pay`, `get`         | "You pay", "You get"                           |
| `swap`, `currencies` | "Swap currencies", "Currency you get"          |
| `held(seconds)`      | "Held for 20 seconds"                          |
| `loading`, `failed`  | "Getting a new rate", "No new rate. Try again" |

## Accessibility

- Both lines are text fields. Their names say the side and the currency in words, "You pay, Euro", and change with the sides.
- After a swap the page has the order that people see, so the keyboard goes from the top line to the bottom one. A field that has focus keeps it.
- A live region says both amounts after a swap or a new currency. The countdown is not read out, a failed one is.
- The countdown runs only while it can be seen.
- With reduced motion the sides change places at once, and the ring goes in steps of a second.

## Related Components

- [SlideToConfirm](/components/slide-to-confirm/): The step after it. Write the amount into its label.
- [AmountInput](/components/amount-input/): An amount in one currency, with a keypad.
- [NumberField](/components/number-field/): One number among other fields.
- [AnimatedNumber](/components/animated-number/): A number that only shows.
