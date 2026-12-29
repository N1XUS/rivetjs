---
title: Money
description: "Amounts in minor units: formats, typed text, exact splits and conversions for any currency."
template: guide
status: experimental
related: [foundations/amount-input, foundations/text-transition]
---

`@rivetjs/cdk/money` holds the small functions around an amount. An amount is a whole number of the smallest unit of its currency: `124050` is €1,240.50. That way sums stay exact.

```ts check
import { convertMinor, formatMoney, splitMinor } from "@rivetjs/cdk/money";

formatMoney(124050, { currency: "EUR" }); // "€1,240.50"
formatMoney(124050, { currency: "EUR", locale: "de-DE" }); // "1.240,50 €"
formatMoney(1200, { currency: "JPY", locale: "ja-JP" }); // "￥1,200"

splitMinor(10000, [1, 1, 1]); // [3334, 3333, 3333]
convertMinor(10000, 162.4, "EUR", "JPY"); // 16240
```

How many decimals a currency has comes from the browser: two for the euro, none for the yen, three for the Kuwaiti dinar.

## Formats

| Function                                   | Result                                             |
| ------------------------------------------ | -------------------------------------------------- |
| `formatMoney(minor, options)`              | The amount with its symbol, as `locale` writes it. |
| `currencySymbol({ currency, locale })`        | `"€"`                                              |
| `currencyDigits(currency)`                 | How many decimals there are.                       |
| `decimalSign(locale)`                      | `"."` or `","`                                     |
| `toMinor(value, currency)`, `fromMinor(…)` | From `12.5` to `1250` and back.                    |

`formatMoney` takes `currency` and:

| Option        | Default  | Behavior                                     |
| ------------- | -------- | -------------------------------------------- |
| `locale`      | `en-US`  | Place of the symbol, separators and digits.  |
| `signDisplay` | `"auto"` | `"always"` writes a plus, `"never"` no sign. |
| `trimZeros`   | `false`  | `€25` instead of `€25.00`. Other cents stay. |
| `isPlain`     | `false`  | Without the symbol.                          |

## Sums

- `splitMinor(total, weights)` splits an amount by weights. The parts always add up to the total: the cents that are left go to the largest remainders.
- `convertMinor(minor, rate, from, to)` converts and rounds once. The two currencies may have different decimals.

## Typed text

While somebody types, `"12."` and `"12"` are the same amount and not the same text. These functions work on that text. It has a dot and no groups in every language.

| Function                        | Result                                                                                   |
| ------------------------------- | ---------------------------------------------------------------------------------------- |
| `typeAmount(text, key, limits)` | The text after one more key, or `null` when it does not fit: a second dot, a third cent. |
| `cleanAmount(input, limits)`    | The text of what somebody pasted: `"1.234,50 €"` becomes `"1234.50"`.                    |
| `readAmount(text, currency)`    | The amount.                                                                              |
| `amountText(minor, currency)`   | The text somebody would have typed for an amount.                                        |
| `formatTyped(text, options)`    | How to show it: groups and symbol of the language, and every typed zero.                 |

`limits` has `digits`, the decimals that can be typed, and `maxLength`, the digits before them (7).
