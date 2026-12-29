# libs/cdk/price-ticker

> **Keep this file current:** ALWAYS update this CLAUDE.md in the same change whenever code in this directory changes (APIs, layout, commands, invariants, gotchas).

`attachPriceTicker(root, options)` → `{ order, refresh, destroy }`; pure `sortPrices`, `moveOf`, `priceLine`, `LINE`. ui = `@rivetjs/ui/price-ticker`. Spec `docs/design/specs/2026-12-24-finance-components-design.md`.

## Files

| File                 | What                                                                |
| -------------------- | ------------------------------------------------------------------- |
| `types.ts`           | `TickerPrice`, options, controller                                  |
| `attach.ts`          | joins everything; one frame, holding by mouse or finger. Start here |
| `rows.ts`            | the rows by id: finds them and their parts, writes price and change |
| `row-line.ts`        | the small line of one row on its way from picture to picture        |
| `places.ts`          | which row stands where, the way there, tells the app                |
| `sort.ts`, `line.ts` | pure, shared with the server: order, path of the small line         |

## Markup

```
[data-price-ticker]
  [data-price-row="id"]      position: absolute; one row high, placed by transform; gets data-direction=up|down
    [data-price-value]       text
    [data-price-change]      text
    [data-price-line]        > <svg><path>, [data-price-dot]
```

Any part of a row may be missing, come later or be drawn anew.

## Invariants

- `refresh()` only marks; one write per frame through `startDrawing`, none while paused / off screen / hidden. What waited > 300 ms is written without motion.
- No layout: rows one height, `translateY(i * 100%)`, tabular digits, `rollNumber` measures only when columns come or go.
- A new price: price and percentage roll, the line bends (`lineBetween`, 320 ms, script draws the path, every picture starts from the one seen), rows go to their places 180 ms later (`ORDER_WAIT`; at once when quiet, by hand or with reduced motion).
- A row overtakes only when 0.02 % ahead; no reorder while a mouse is over the list or a finger is on it.
- Parts are looked up again at every write (`findParts`): a missing one is skipped, one that is new gets the text and line of now, without motion.
- `onPrices(ids)` after a write that changed something, for content an app draws. Without a reader nothing more runs.
- A row made anew by the list goes on from the old one: same line, same place, also halfway (`createRow`).
- `onOrder` after all rows rest: the app reorders the page then (not while the focus is inside).

## Tests

- `../tests/price-ticker.browser.test.tsx`; ui `libs/ui/tests/finance-set.server.test.tsx`; production pages: ui-docs examples `price-ticker-*`, `showcase-finance`.
