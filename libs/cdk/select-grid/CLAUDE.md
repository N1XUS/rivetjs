# libs/cdk/select-grid

> **Keep this file current:** ALWAYS update this CLAUDE.md in the same change whenever code in this directory changes (APIs, layout, commands, invariants, gotchas).

`@rivetjs/cdk/select-grid`: `attachSelectGrid(grid, options)` → `{ toggle, key, focus, press, cancel, destroy }`. State belongs to the host: `selectedKeys` / `onSelectionChange`, `columns` / `onColumnsChange`. Base = `../gestures`. ui = `@rivetjs/ui/select-grid`. Spec `docs/design/specs/2026-12-23-touch-components-design.md`.

## DOM contract

- `[data-select-grid]` with `--select-grid-columns` in its own `style` > … > `button[data-select-item][data-key]`; `data-selecting` on the grid during a sweep.
- CSS: `touch-action: pan-y`, `overflow-anchor: none`.

## Invariants

- Sweep = hold 300 ms, or sideways at once (touch), any direction (mouse). First item decides adding / removing. Way checked every 8 px.
- Item boxes are measured once at the start; after that only arithmetic + how far the grid scrolled. Edge scrolling: 56 px, rAF only while near an edge.
- Second finger → sweep cancelled, selection as before the sweep; from then ×1.25 of the distance = one column. Trackpad pinch = `wheel` + Control.
- Columns: a `MutationObserver` on `style` sees the new value, puts the old one back, measures, applies, scrolls so the anchor stays, plays FLIP. So app changes animate too, and a host that refuses the change moves nothing.
- The old value goes back BEFORE any layout read: fewer rows would clamp `scrollTop`.
- Anchor: item between the fingers → focused → first visible. A grid at its beginning without a pinch point stays there.
- Tab stops: all items until the first focus, then one.

## Tests

- `../tests/select-grid.browser.test.tsx`; ui `libs/ui/tests/select-grid.server.test.tsx`; cold first sweep on a production page: ui-docs examples `select-grid-*`.
