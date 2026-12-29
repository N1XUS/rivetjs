# libs/cdk/split-bill

> **Keep this file current:** ALWAYS update this CLAUDE.md in the same change whenever code in this directory changes (APIs, layout, commands, invariants, gotchas).

`@rivetjs/cdk/split-bill`: `attachSplitBill(root, options, first?)` → `{ value, press, key, toggle, setAmount, even, show, refresh, destroy }`; pure `splitBillPose(shares, width)` for the server. Base = `../gestures`, `splitMinor` of `../money`, `rollNumber`. ui = `@rivetjs/ui/split-bill`. Spec `docs/design/specs/2026-12-24-finance-components-design.md`.

## Files

| File        | What                                                                           |
| ----------- | ------------------------------------------------------------------------------ |
| `attach.ts` | what an app can do: join, leave, exact amount, even, show, refresh. Start here |
| `ledger.ts` | who takes part, the exact shares and the whole amounts. No page                |
| `lines.ts`  | the lines between neighbors: finger and keys                                   |
| `bar.ts`    | the bar on its way from one set of shares to another; its width and sizes      |
| `pose.ts`   | styles for a set of shares, pure. Server and browser                           |
| `texts.ts`  | rolling amounts, and what a screen reader says                                 |
| `parts.ts`  | finds the parts by attribute                                                   |
| `types.ts`  | value, options, controller                                                     |

## Markup

```
[data-split-bar]               container-type: inline-size; direction: ltr; mirrored as a whole for right to left
  [data-split-part="id"]       a frame as wide as the bar that cuts off what hangs out (overflow: hidden, rounded,
                               transform-origin: 100% 50%)
    [data-split-fill]          in it the color, as wide and as rounded
  [data-split-photo="id"]      in the middle of the part
  [data-split-handle="id"]     role="slider": the line before this person. The first person has none; data-dragging
[data-split-total]             text
[data-split-person="id"]       a button that takes part or not (aria-pressed)
  [data-split-amount]          text
```

## Invariants

- `amounts` = whole numbers that add up to `total` (`splitMinor`, or both sides of one line). `shares` = what was decided, exact: another total and back gives the same cents.
- Not in `value` = does not take part. A 0 in it does.
- A handle belongs to the person after it: when somebody leaves, only that person's line goes, nothing jumps. First one who takes part has none (`inert`, opacity 0).
- One spring (0 → 1 between two sets of shares) writes `transform` / `opacity`; no layout, no `clip-path` (not smooth in Safari): a part is a frame with `overflow: hidden` that moves to its end, the color in it moves back to its start. The width only decides the size of the pictures and comes from a `ResizeObserver` (0 while hidden, in a closed receipt: 320 is assumed).
- Positions count from the left. RTL = CSS mirrors the whole bar (`scale: -1 1`), pictures are mirrored back; script only turns the sign of `x` and of the horizontal arrows.
- The middle of two neighbours is sticky for a finger, never for a key.
- Controller owns: texts, `aria-value*`, `aria-label`, `tabindex`, `inert` of the handles, `aria-pressed` of the people. JSX must not bind them live.
- While a line is moved only the amounts that changed are formatted and written (`rollChanged`).
- `refresh()` reports when another total or other people change the amounts.
- Parts are found by attribute only (the color in a part = `[data-split-fill]`), each may be missing; `look()` before every action finds what came, went or was made again (a resumed row; ui writes a signal its rows read before it attaches, so they are adopted first), one drag per handle element.
- `people` is live: call `refresh()` when the page has their rows. Stays = keeps share, element and place on the way; new = not in, share 0; gone = the others take the share by theirs.
- `setAmount(id, amount)`: exact amount for one, the rest by the others' shares (even when they have none). Refused for the only one who takes part.
- Order of the digits after a change: sum first, then 70 + 65 ms per person whose amount changed, 26 ms per digit. Tuned with the user, do not touch.

## Tests

- `../tests/split-bill.browser.test.tsx`; ui `libs/ui/tests/split-bill.server.test.tsx`; production pages: ui-docs examples `split-bill-*`.
