# libs/cdk/order-book

> **Keep this file current:** ALWAYS update this CLAUDE.md in the same change whenever code in this directory changes (APIs, layout, commands, invariants, gotchas).

`attachOrderBook(root, options)` → `{ order, press, hover, key, input, blur, refresh, destroy }`; pure `orderFor`, `orderOf`, `depthOf`, `bookKey`. ui = `@rivetjs/ui/order-book`. Spec `docs/design/specs/2026-12-24-finance-components-design.md`.

## Files

- `book.ts` arithmetic. `attach.ts` rows, gestures.

## Invariants

- A size that changes again within 600 ms (`RESTLESS`) is written, not rolled: digits that never rest cannot be read.
- Row = price (`data-book-level="ask 101.24"`); new rows are clones of the first row in the markup, leaving ones stay 300 ms with `aria-hidden`.
- Places and bars are written, CSS transitions move them: ten changes a second cost no layout. A new row stands one place further out for one frame.
- DOM order = highest to lowest price (reading order).
- Mark: finger / mouse / keys, else the pressed level, else `options.order`; an `order` that changes after the press lets the level go. A mark is a count of levels, not a price: it stays at the same depth when the book changes.

## Tests

- `../tests/order-book.browser.test.tsx`; ui `libs/ui/tests/finance-set.server.test.tsx`; production pages: ui-docs examples `order-book-*`, `showcase-finance`.
