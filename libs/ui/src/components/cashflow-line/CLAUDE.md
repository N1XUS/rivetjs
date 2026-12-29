# libs/ui/src/components/cashflow-line

> **Keep this file current:** ALWAYS update this CLAUDE.md in the same change whenever code in this directory changes (APIs, layout, commands, invariants, gotchas).

`@rivetjs/ui/cashflow-line`: bills on the line of a month, dragged to another day. Behaviour = `@rivetjs/cdk/cashflow-line`. Spec `docs/design/specs/2026-12-24-finance-components-design.md`.

## Files

| File                        | What                                                         |
| --------------------------- | ------------------------------------------------------------ |
| `root.tsx`, `root-props.ts` | `CashflowLine`: puts everything together. Start here         |
| `month.ts`                  | the props as numbers of days, places along the line          |
| `words.ts`, `labels.ts`     | what is said; our English words                              |
| `first-picture.ts`          | what the server draws                                        |
| `behavior.ts`               | the cdk on the root, attached with the first touch or change |
| `context.ts`                | what the root shares, `useCashflowLine`                      |
| `head.tsx`                  | Head, Headline, Lowest                                       |
| `field.tsx`, `drawing.tsx`  | Field; the SVG in it                                         |
| `items.tsx`                 | Items, Item, Coin                                            |
| `ticks.tsx`, `tip.tsx`      | Ticks; Tip                                                   |

## Invariants

- The bills are a live list. `attach()` and `refresh()` write `moved`, which every bill and stem reads: rows of a resumed page are ours before the cdk places them.
- The server knows no width: rows of bills are worked out for three widths (`--cashflow-line-level-0..2`), a container query picks one until the cdk takes over.
- First picture = first frame of the cdk (test in `shop-parts-charts.browser.test.tsx`): both use `cashflowShape` and `cashflowLevels`.
- New data is handed on in a microtask: the bills of the app are in the page then.
- The bubble words are written by the cdk only into our own `data-cashflow-tip-title` / `-text`; content of an app reads the state.

## Tests

- `libs/ui/tests/finance-set.server.test.tsx`; cdk `libs/cdk/tests/{cashflow-line,shop-parts-charts}.browser.test.tsx`; ui-docs examples `cashflow-line-*`.
