# libs/cdk/currency-swap

> **Keep this file current:** ALWAYS update this CLAUDE.md in the same change whenever code in this directory changes (APIs, layout, commands, invariants, gotchas).

`@rivetjs/cdk/currency-swap`: `attachCurrencySwap(root, options)` → `{ value, received, press, edit, swap, pick, setAmount, show, refresh, destroy }`; `attachRateHold(element, options, ring?)` → `{ left, state, restart, renew, destroy }`; pure `formatRate`, `trendPoints`, `trendPath`. Base = `../gestures`, `../money`, `rollNumber` + `stage.ts` of `../text-transition`. ui = `@rivetjs/ui/currency-swap`. Spec `docs/design/specs/2026-12-24-finance-components-design.md`.

## Files

| File             | What                                                                |
| ---------------- | ------------------------------------------------------------------- |
| `types.ts`       | value, options, controller                                          |
| `attach.ts`      | what a person or the app can do: type, turn, pick, show. Start here |
| `sides.ts`       | the two sides, and which of them is paid now                        |
| `amounts.ts`     | works out the other amount, writes both                             |
| `crossing.ts`    | the way of both sides to each other's place                         |
| `coin.ts`        | the coin turns over                                                 |
| `letters.ts`     | the letters of a currency change one after the other                |
| `rate-row.ts`    | rate, codes and line under the sides, after a wait                  |
| `line.ts`        | bends the line of the last days                                     |
| `rate.ts`        | rate as text, places of the line. Pure, for the server too          |
| `hold.ts`        | countdown of a held rate; `hold-ring.ts` its ring                   |
| `play-spring.ts` | one spring in one element, played by the browser                    |
| `parts.ts`       | finds the parts by attribute                                        |

ui (`libs/ui/src/components/currency-swap`): `root.tsx`, `sides.tsx` (Sides, Side, SideLabel), `currency.tsx` (Currency, Coin), `amount.tsx`, `turn.tsx`, `rate.tsx` (Rate, Quote, Trend), `hold.tsx`, `picks.tsx`; `swap-state.ts` (who holds the value), `swap-driver.ts` (attaches at the first use, again for other sides), `rate-hold.ts`, `controller-options.ts`, `context.ts`, `side-context.ts`, `labels.ts`.

## Markup

```
[data-currency-swap]                        gets --currency-swap-turns
  [data-currency-sides]                     optional: a grid with two equal rows; its row gap is the way between the sides
    [data-currency-side="EUR"] twice        what is paid stands first; gets data-role="pay | get", data-over="front | back" on its way
      [data-currency-coin]                  optional: the symbol. With data-currency-face it turns over, and what is on it is the app's
      [data-currency-code]                  optional: the letters, one text node
      [data-currency-figure]
        [data-currency-text]                optional: the amount, one text node
        input[data-currency-field]          optional: the real field over it; while it has focus it shows its own text
  [data-currency-turn]                      optional: the button that changes the sides
  [data-currency-rate]                      optional: the rate, one text node
  [data-currency-unit="from | to"]          optional: the codes beside the rate
  svg[data-currency-line] > path, circle    optional: the last days
  [data-currency-pick="EUR"]                optional: chooses what is received; gets aria-pressed
```

## Invariants

- A side keeps its currency; both sides are ONE spring (`crossing.ts`: 0 as in the page, 1 the other way round, 210/23), so a press half way keeps place and speed; front / back is decided only when the flight starts.
- At rest no transform: `settle()` lets the two sides change places in the page; what stands between them never moves (the button has the focus). A focused field is not moved: transforms stay until the next swap.
- Every part is optional and found with `ownPart`; without `[data-currency-sides]` the two sides are elements outside of the page. `options.value` wins over the fields.
- `[data-currency-coin][data-currency-face]`: the app's picture. The coin turns over, `onFace` at its edge, no text written. `onView` before `onChange`, also after `show` / `refresh`.
- `base` = the side typed in, or with `pick` the one that keeps its currency; the other follows. Rates need not be symmetric.
- The rate waits (260 ms after swap / pick); `refresh()` must not cut a waiting one off (an app answers every `onChange`): `rateRow.isWaiting()`.
- The controller owns texts, `aria-label` of the fields, `data-role`, `aria-pressed` of the picks, `--currency-swap-length` / `-turns`. JSX must not bind these live.
- One line for every pair: `trendLine(path, circle).to(places)` bends it, each day from its place and speed (critically damped, pace 15, oldest first over 90 ms); a second pair half way turns it round. While it bends it has the corners of both lines (numbers of days may differ), at rest only those of the new one; the dot is on its end at every frame. It reads the server's `d`.
- `hold.ts`: `stroke-dasharray` only while the ring moves: round caps leave a dot at rest.
- Letters of the chips and all other waits: `animateAfter`, never `delay` (Safari starts a delayed animation late on a busy page).
- Hold: wall clock; timers only while on screen and tab open.

## Tests

- `../tests/currency-swap.browser.test.tsx`, with ui parts `shop-parts-pickers.browser.test.tsx`; ui `libs/ui/tests/currency-swap.server.test.tsx`; production pages: ui-docs examples `currency-swap-*`.
