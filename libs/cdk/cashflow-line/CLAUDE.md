# libs/cdk/cashflow-line

> **Keep this file current:** ALWAYS update this CLAUDE.md in the same change whenever code in this directory changes (APIs, layout, commands, invariants, gotchas).

`attachCashflowLine(root, options)` → `{ plan, days, press, hover, key, input, blur, refresh, destroy }`; pure `cashflowPlan`, `cashflowShape`, `cashflowLevels`, `dayOf`, `dateOf`. ui = `@rivetjs/ui/cashflow-line`. Spec `docs/design/specs/2026-12-24-finance-components-design.md`.

## Files

- `plan.ts` arithmetic and picture, shared with the server. `attach.ts` bills, line, bubble. Reading the line = `../scrub-chart` without `[data-scrub-range]`.

## Invariants

- Days = whole numbers since 1970, no time zone. Items up to `today` only count.
- The curve is monotone per step (harmonic slopes): never below / above the days it joins.
- Per frame only transforms and path data. x in `cqi` of the field, so a resize moves nothing by script.
- Levels of bills depend on the width in steps (`WIDTHS`): the server writes all three, a container query picks one.
- `FIELD`: three levels of bills fit under the lowest point of the line; more would cover it. `[data-cashflow-today]` follows the line (its scale changes with the lowest day).
- The line goes from the shown one (`shown`), also in the middle of a move.

## Tests

- `../tests/cashflow-line.browser.test.tsx`; ui `libs/ui/tests/finance-set.server.test.tsx`; production pages: ui-docs examples `cashflow-line-*`, `showcase-finance`.
