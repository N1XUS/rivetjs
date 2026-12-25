# libs/cdk/currency-swap

> **Keep this file current:** ALWAYS update this CLAUDE.md in the same change whenever code in this directory changes (APIs, layout, commands, invariants, gotchas).

`@rivetjs/cdk/currency-swap`: `attachCurrencySwap(root, options)` → `{ value, received, press, edit, swap, pick, show, refresh, destroy }`; `attachRateHold(element, options, ring?)` → `{ left, state, restart, renew, destroy }`; pure `formatRate`, `trendPoints`, `trendPath`. Base = `../gestures`, `../money`, `rollNumber` + `stage.ts` of `../text-transition`. ui = `@rivetjs/ui/currency-swap`. Spec `docs/design/specs/2026-12-24-finance-components-design.md`.

## Files

- `attach.ts` sides, amounts, coin, letters. `line.ts` the line of the last days. `hold.ts` countdown. `rate.ts` pure, for the server too.

## Invariants

- A side keeps its currency; both sides are ONE spring (`go`: 0 as in the page, 1 the other way round, 210/23), so a press half way keeps place and speed; front / back is decided only when the flight starts.
- At rest no transform: `settle()` puts the sides into the seen order around the button (button never moves, it has the focus). A focused field is not moved: transforms stay until the next swap.
- `base` = the side typed in; the other follows. Rates need not be symmetric.
- `showRate` waits (260 ms after swap / pick); `refresh()` must not cut a waiting one off (an app answers every `onChange`): `timer === undefined` check.
- The controller owns texts, `aria-label` of the fields, `data-role`, `aria-pressed` of the picks, `--currency-swap-length` / `-turns`. JSX must not bind these live.
- One line for every pair: `trendLine(path, circle).to(places)` bends it, each day from its place and speed (critically damped, pace 15, oldest first over 90 ms); a second pair half way turns it round. While it bends it has the corners of both lines (numbers of days may differ), at rest only those of the new one; the dot is on its end at every frame. It reads the server's `d`.
- `hold.ts`: `stroke-dasharray` only while the ring moves: round caps leave a dot at rest.
- Letters of the chips and all other waits: `waitFirst`, never `delay` (Safari starts a delayed animation late on a busy page).
- Hold: wall clock; timers only while on screen and tab open.

## Tests

- `../tests/currency-swap.browser.test.tsx`; ui `libs/ui/tests/currency-swap.server.test.tsx`; production pages: ui-docs examples `currency-swap-*`.
