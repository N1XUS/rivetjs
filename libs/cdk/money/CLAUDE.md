# libs/cdk/money

> **Keep this file current:** ALWAYS update this CLAUDE.md in the same change whenever code in this directory changes (APIs, layout, commands, invariants, gotchas).

`@rivetjs/cdk/money`: pure functions, no DOM. Used by `amount-input`, `currency-swap`, `payment-card`, `split-bill`, `transaction-row` (cdk + ui). Spec `docs/design/specs/2026-12-24-finance-components-design.md`.

## Invariants

- Amount = integer in minor units; decimals of a currency from `Intl` (`currencyDigits`), never a table here.
- Typed text (`AmountText`) = canonical: dot, no groups, latin digits; `formatTyped` turns it into the language and keeps typed zeros (`"12.0"`). `amountText(1250)` = `"12.50"`, `amountText(1200)` = `"12"`.
- `splitMinor` = largest remainder: the parts always add up.
- `Intl` objects come from `../i18n/intl-cache.ts`; same output on server and client (narrow symbol; Node and browsers may differ in ICU for rare currencies).
- `cleanAmount`: last separator with 1 to `digits` figures behind it is the decimal sign, other separators are groups; Arabic, Devanagari and Bengali digits are read.

## Tests

- `../tests/money.test.ts`.
