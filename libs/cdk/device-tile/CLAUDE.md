# libs/cdk/device-tile

> **Keep this file current:** ALWAYS update this CLAUDE.md in the same change whenever code in this directory changes (APIs, layout, commands, invariants, gotchas).

`@rivetjs/cdk/device-tile`: `attachDeviceTile(root, { isOpen, isFinished, onClose })` → `{ key, refresh, destroy }`. A tile that opens over its group, one element all the way. Spec `docs/design/specs/2026-12-24-home-devices-design.md`. ui = `@rivetjs/ui/device-tile`.

## Markup

```
[data-device-group]                    what an open tile lies over; `position: relative`
  [data-device-tile]                   keeps its cell
    [data-device-face]                 the tile: fills its cell, and the group (or a part of it) while open. Required, all others may be missing or come later
      [data-device-level]              the fill, over the whole height of the face
      [data-device-icon] > [data-device-icon-face]   the face hops
      [data-device-name], [data-device-power]
      [data-device-extra]              any number of pieces of an app: they go along with the tile
      [data-device-status]             words that are larger when open: same shape, another font size
      [data-device-panel]              the details, `display: none` while closed and not `data-closing`
      [data-device-expand], [data-device-close]
```

Written: `data-open` (the first value by the server), `data-closing`, `data-opened` (opened by hand: the details may move in) on the tile; `--device-tile-top` on the face; `--device-tile-seen` on the panel (its opacity when it turns round).

## Invariants

- Shape = `reshaper` of `../gestures` (one per group): open 300 / 30, close 380 / 37. CSS owns both layouts (`data-open`: cell `position: static`, face absolute in the group).
- `data-open` / `data-closing` / `data-opened` / `--device-tile-top` are written here; ui prints only the first `data-open`.
- Status: font size and line height change by the same factor, or the scaled words jump at the end.
- The level is scaled as a whole (height ratio), its content is moved by CSS inside: a changing fill and an opening tile do not disturb each other.
- Details fade by CSS animations from `--device-tile-seen` (written when it turns round): a transition does not start out of a running animation.
- Focus: expand → close and back; on the switch it stays. What was in the panel goes to expand.
- One tile moves per group; another one that opens puts the first at home at once.
- Only the face is required; parts are looked up at each change and only in their own tile (`ownPart`). `[data-device-extra]` (any number, app content) slides along; `[data-device-icon-face]` hops. No close / expand button: focus goes to the switch.
- Asked / answered / failed is the ui's (`libs/ui/src/utils/answer.ts`), contract `../device`.
- Tests: `../tests/device-tile.browser.test.tsx`; ui `libs/ui/tests/device-tile-parts.test.tsx`, `devices-set*.test.tsx`.
