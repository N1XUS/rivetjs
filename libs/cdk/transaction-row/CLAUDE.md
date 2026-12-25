# libs/cdk/transaction-row

> **Keep this file current:** ALWAYS update this CLAUDE.md in the same change whenever code in this directory changes (APIs, layout, commands, invariants, gotchas).

`@rivetjs/cdk/transaction-row`: `attachTransactionRow(row, { onOpenChange })` → `{ isOpen, toggle, press, key, arrive, destroy }`. Base = `../gestures` (`springValue`). ui = `@rivetjs/ui/transaction-row`. Spec `docs/design/specs/2026-12-24-finance-components-design.md`.

## Invariants

- Both resting faces are CSS on `[data-open]`; script writes styles only on the way and clears them at rest. The numbers of `pose(1)` in `attach.ts` and of `[data-open]` in the style sheet must be the same: thumb +6 / +6 px × 1.5, name +30 / +2 px, amount to 100 px from the start, +37 px × `--transaction-row-scale` (1.7).
- `[data-open]` = the receipt has a place in the page: set before it opens, removed after it closed. `aria-expanded` changes with the press.
- The row's `height` is animated, so everything after it in the page follows: a card around the list, text below it (as `Disclosure` does). Layout runs per frame for those ~400 ms, no finger is down then. Everything inside the row is `transform` / `opacity`.
- `measure()` only at rest: on the way the animation decides `offsetHeight`.
- The row needs `container-type: inline-size` (`100cqi` in the way of the amount) and `overflow: clip`.
- One open per `[data-transaction-list]`, unless `[data-multiple]`. A row that is open since the server and has no controller yet is closed by a click on its button.
- `arrive()` = negative margin, so it goes together with opening. The list clips (`overflow: clip`, a flex column: no collapsing margins).

## Tests

- `../tests/transaction-row.browser.test.tsx`; ui `libs/ui/tests/transaction-row.server.test.tsx`; production pages: ui-docs examples `transaction-row-*`.
- `attach` links button and receipt itself (`aria-controls` + id): the ui component needs no `@rivetjs/cdk/id`.
