# libs/cdk/transaction-row

> **Keep this file current:** ALWAYS update this CLAUDE.md in the same change whenever code in this directory changes (APIs, layout, commands, invariants, gotchas).

`@rivetjs/cdk/transaction-row`: `attachTransactionRow(row, { onOpenChange })` → `{ isOpen, toggle, press, key, arrive, destroy }`. Base = `../gestures` (`springValue`). ui = `@rivetjs/ui/transaction-row`. Spec `docs/design/specs/2026-12-24-finance-components-design.md`.

## Files

| File | What |
| --- | --- |
| `types.ts` | options, controller |
| `attach.ts` | open, close, arrive; the other rows of the list. Start here |
| `way.ts` | measures both ends, styles of every part at each share of the way |

## Markup

```
[data-transaction-list]              optional: one open row at a time; data-multiple allows more
  [data-transaction-row]             data-open while the receipt has a place in the page, also while it closes
    [data-transaction-surface]       fades in behind the receipt
    [data-transaction-head]          the button
      [data-transaction-thumb], [data-transaction-name], [data-transaction-amount]
    [data-transaction-more]          the receipt; its children come one after the other
```

## Invariants

- Both resting faces are CSS on `[data-open]`; script writes styles only on the way and clears them at rest. The numbers of `pose(1)` in `way.ts` and of `[data-open]` in the style sheet must be the same: thumb +6 / +6 px × 1.5, name +30 / +2 px, amount to 100 px from the start, +37 px × `--transaction-row-scale` (1.7).
- `[data-open]` = the receipt has a place in the page: set before it opens, removed after it closed. `aria-expanded` changes with the press.
- The row's `height` is animated, so everything after it in the page follows: a card around the list, text below it (as `Disclosure` does). Layout runs per frame for those ~400 ms, no finger is down then. Everything inside the row is `transform` / `opacity`.
- Parts are looked up when they are needed, on the way in every frame (an app may draw one again when the row opens), each may be missing: no `more` = the row does not open. Names of the relation (`linkParts`) are written at attach and again when it opens.
- `--transaction-row-amount-top` (12 px, set by the look, read like the scale): place of the amount at rest, so that it stands 49 px from the top in every open row.
- `--transaction-row-amount-height` on the row from the press until it is closed: ui makes the open head higher for an amount of more than one line (24 px = the 106 px of `min-height`).
- `measure()` only at rest: on the way the animation decides `offsetHeight`.
- The row needs `container-type: inline-size` (`100cqi` in the way of the amount) and `overflow: clip`.
- One open per `[data-transaction-list]`, unless `[data-multiple]`. A row that is open since the server and has no controller yet is closed by a click on its button.
- `arrive()` = negative margin, so it goes together with opening. The list clips (`overflow: clip`, a flex column: no collapsing margins).

## Tests

- `../tests/transaction-row.browser.test.tsx`; the seams between the files `../tests/transaction-row-parts.browser.test.tsx`; ui `libs/ui/tests/transaction-row.server.test.tsx`; production pages: ui-docs examples `transaction-row-*`.
- `attach` links button and receipt itself (`aria-controls` + id): the ui component needs no `@rivetjs/cdk/id`.
