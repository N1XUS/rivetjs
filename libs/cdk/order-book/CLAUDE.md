# libs/cdk/order-book

> **Keep this file current:** ALWAYS update this CLAUDE.md in the same change whenever code in this directory changes (APIs, layout, commands, invariants, gotchas).

`attachOrderBook(root, options)` → `{ order, press, hover, key, input, blur, pick, refresh, destroy }`; pure `orderFor`, `orderOf`, `depthOf`, `bookKey`, `bookRows`. ui = `@rivetjs/ui/order-book`. Spec `docs/design/specs/2026-12-24-finance-components-design.md`.

## Files

| File | What |
| --- | --- |
| `types.ts` | options, controller |
| `attach.ts` | the wiring: one write per frame, what an app asks for. Start here |
| `book.ts` | arithmetic without a page: sides, depth, orders, rows. Also writes the markup of the server |
| `marking.ts` | which levels are marked, and by whom |
| `ladder-events.ts` | mouse, finger, press and keys → `marking.ts` |
| `geometry.ts` | which level is at a place; the one measurement |
| `rows.ts` | which rows there are: new, moved, leaving |
| `row.ts` | writes one row: copy, numbers, place, fading |
| `app-rows.ts` | the same list for an app that draws the rows (`onRows`) |
| `middle.ts` | what stands between the sides, the words, the range input |
| `number.ts` | writes or rolls one number |

## Markup

```
[data-order-book]
  [data-book-ladder]                 position: relative
    [data-book-level="ask 101.24"]   one level: position: absolute, one row high, placed by transform
      [data-book-bar]                scaled along x: how much there is up to here
      [data-book-price], [data-book-amount]      text
    [data-book-middle], [data-book-words]        text between the sides
    [data-book-input]                -levels … levels: below zero the bids, above it the asks
```

## Invariants

- A size that changes again within 600 ms (`RESTLESS`) is written, not rolled: digits that never rest cannot be read.
- Row = price (`data-book-level="ask 101.24"`); new rows are clones of the first row in the markup, leaving ones stay 300 ms with `aria-hidden`.
- Gone rows are marked as leaving before the others are put in order (`rows.ts` `draw`): otherwise eating the best price inserts every row again and the slide is lost.
- A row taken over from the server whose text shows an older amount is written at the first draw.
- Places and bars are written, CSS transitions move them: ten changes a second cost no layout. A new row stands one place further out for one frame.
- `onRows`: the app draws, no `cloneNode`, no reordering here; a leaving level stays in the list 300 ms and keeps its element when it comes back. ui: `OrderBook.Levels` (keyed `For`); the default ladder uses the copies, so it pays for no list.
- A book that is empty on the server needs one hidden row as a pattern (ui draws it).
- `refresh(true)`: digits or language changed, every number is written again.
- All parts are optional, found with `ownPart`; `controlIn`: a button in a row keeps its press.
- DOM order = highest to lowest price (reading order).
- Mark: finger / mouse / keys, else the pressed level, else `options.order`; an `order` that changes after the press lets the level go. A mark is a count of levels, not a price: it stays at the same depth when the book changes.

## Tests

- `../tests/order-book.browser.test.tsx`; the seams between the files `../tests/order-book-parts.browser.test.tsx`; with ui parts `shop-parts-pickers.browser.test.tsx`; ui `libs/ui/tests/finance-set.server.test.tsx`; production pages: ui-docs examples `order-book-*`, `showcase-finance`.
