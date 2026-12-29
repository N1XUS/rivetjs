# libs/ui/src/components/price-ticker

> **Keep this file current:** ALWAYS update this CLAUDE.md in the same change whenever code in this directory changes (APIs, layout, commands, invariants, gotchas).

`@rivetjs/ui/price-ticker`: a list of live prices. Behaviour = `@rivetjs/cdk/price-ticker`. Spec `docs/design/specs/2026-12-24-finance-components-design.md`.

## Files

| File                               | What                                                                                 |
| ---------------------------------- | ------------------------------------------------------------------------------------ |
| `root.tsx`, `root-props.ts`        | `PriceTicker`: puts everything together. Start here                                  |
| `behavior.ts`                      | the cdk on the list, attached when the list is seen; writes `shown`, `seen`, `order` |
| `first-row.ts`                     | what a row shows until the cdk writes                                                |
| `words.ts`, `labels.ts`            | price and percent in the language of the app; our English words                      |
| `context.ts`                       | what root and row share, `usePriceTicker`                                            |
| `head.tsx`                         | Head, Label, PauseButton                                                             |
| `list.tsx`, `row.tsx`              | List; Row                                                                            |
| `row-words.tsx`, `row-numbers.tsx` | RowWords, RowName, RowDescription; RowLine, RowNumbers, RowPrice, RowChange          |

## Invariants

- Starts when the list is seen (`clientEffect` `visible`), not with the first touch: prices are live.
- After it is attached the cdk writes prices, lines and places. RowPrice, RowChange and RowLine keep their first text and path.
- What an app draws reads `shown`: prices the cdk has written, once per frame at most. It is written once before the cdk is attached: rows of a resumed page are ours before their digits are cut up.
- `order` = rows in the page, `seen` = rows as people see them. `order` waits while the focus is in the list, and catches up when it leaves (`watchFocus`).
- The list goes by id, never by item: a new price is a new object (`itemOf`).
- Row height is `--price-ticker-row`; the `transform` of a row is the cdk's (`keptStyle`).

## Tests

- `libs/ui/tests/finance-set.server.test.tsx`; cdk `libs/cdk/tests/{price-ticker,shop-parts}.browser.test.tsx`; ui-docs examples `price-ticker-*`.
