# libs/cdk/split-bill

> **Keep this file current:** ALWAYS update this CLAUDE.md in the same change whenever code in this directory changes (APIs, layout, commands, invariants, gotchas).

`@rivetjs/cdk/split-bill`: `attachSplitBill(root, options, first?)` → `{ value, press, key, toggle, even, show, refresh, destroy }`; pure `splitBillPose(shares, width)` for the server. Base = `../gestures`, `splitMinor` of `../money`, `rollNumber`. ui = `@rivetjs/ui/split-bill`. Spec `docs/design/specs/2026-12-24-finance-components-design.md`.

## Files

- `attach.ts` amounts, gestures, texts. `pose.ts` styles per share, same strings on server and client.

## Invariants

- `amounts` = whole numbers that add up to `total` (`splitMinor`, or both sides of one line). `shares` = what was decided, exact: another total and back gives the same cents.
- Not in `value` = does not take part. A 0 in it does.
- A handle belongs to the person after it: when somebody leaves, only that person's line goes, nothing jumps. First one who takes part has none (`inert`, opacity 0).
- One spring (0 → 1 between two sets of shares) writes `transform` / `opacity`; no layout, no `clip-path` (not smooth in Safari): a part is a frame with `overflow: hidden` that moves to its end, the color in it moves back to its start. The width only decides the size of the pictures and comes from a `ResizeObserver` (0 while hidden, in a closed receipt: 320 is assumed).
- Positions count from the left. RTL = CSS mirrors the whole bar (`scale: -1 1`), pictures are mirrored back; script only turns the sign of `x` and of the horizontal arrows.
- The middle of two neighbours is sticky for a finger, never for a key.
- Controller owns: texts, `aria-value*`, `aria-label`, `tabindex`, `inert` of the handles, `aria-pressed` of the people. JSX must not bind them live.
- `refresh()` reports when another total changes the amounts.

## Tests

- `../tests/split-bill.browser.test.tsx`; ui `libs/ui/tests/split-bill.server.test.tsx`; production pages: ui-docs examples `split-bill-*`.
