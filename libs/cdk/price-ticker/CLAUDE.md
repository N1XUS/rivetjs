# libs/cdk/price-ticker

> **Keep this file current:** ALWAYS update this CLAUDE.md in the same change whenever code in this directory changes (APIs, layout, commands, invariants, gotchas).

`attachPriceTicker(root, options)` → `{ order, refresh, destroy }`; pure `sortPrices`, `moveOf`, `priceLine`, `LINE`. ui = `@rivetjs/ui/price-ticker`. Spec `docs/design/specs/2026-12-24-finance-components-design.md`.

## Files

- `line.ts` small line, shared with the server. `attach.ts` writes, order.

## Invariants

- `refresh()` only marks; one write per frame through `startDrawing`, none while paused / off screen / hidden. What waited > 300 ms is written without motion.
- No layout: rows one height, `translateY(i * 100%)`, tabular digits, `rollNumber` measures only when columns come or go.
- A row overtakes only when 0.02 % ahead; no reorder while a mouse is over the list or a finger is on it.
- `onOrder` after all rows rest: the app reorders the page then (not while the focus is inside).

## Tests

- `../tests/price-ticker.browser.test.tsx`; ui `libs/ui/tests/finance-set.server.test.tsx`; production pages: ui-docs examples `price-ticker-*`, `showcase-finance`.
