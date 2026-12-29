# libs/cdk/select-grid

> **Keep this file current:** ALWAYS update this CLAUDE.md in the same change whenever code in this directory changes (APIs, layout, commands, invariants, gotchas).

`@rivetjs/cdk/select-grid`: `attachSelectGrid(grid, options)` → `{ activate, toggle, selectAll, clear, key, focus, press, cancel, destroy }`. State belongs to the host: `selectedKeys` / `onSelectionChange`, `columns` / `onColumnsChange`. Base = `../gestures`. ui = `@rivetjs/ui/select-grid`. Spec `docs/design/specs/2026-12-23-touch-components-design.md`.

## Files

| File         | What                                                                    |
| ------------ | ----------------------------------------------------------------------- |
| `types.ts`   | options, controller, point                                              |
| `attach.ts`  | puts it together: selection of all / none, click, controller            |
| `sweep.ts`   | hold and sweep: brush, scrolling at the edge, the selection from before |
| `columns.ts` | watches `--select-grid-columns`: anchor, FLIP of the items              |
| `pinch.ts`   | two fingers and the trackpad wheel → another number of columns          |
| `keys.ts`    | arrows, Shift, shortcuts, one Tab stop, Space before a click            |
| `items.ts`   | finds items, headings, the scroller, the item in the next row           |

## DOM contract

- `[data-select-grid]` with `--select-grid-columns` in its own `style` > … > `button[data-select-item][data-key]`; `data-selecting` on the grid during a sweep.
- `[data-select-heading]` (optional): a line across all columns between the items. Moves with them, is never selected, focused or an anchor.
- CSS: `touch-action: pan-y`, `overflow-anchor: none`.

## Invariants

- Sweep = hold 300 ms, or sideways at once (touch), any direction (mouse). First item decides adding / removing. Way checked every 8 px.
- Item boxes are measured once at the start; after that only arithmetic + how far the grid scrolled. Edge scrolling: 56 px, rAF only while near an edge.
- Second finger → sweep cancelled (`undo`), selection as before the sweep; from then ×1.25 of the distance = one column. Trackpad pinch = `wheel` + Control.
- Columns: a `MutationObserver` on `style` sees the new value, puts the old one back, measures, applies, scrolls so the anchor stays, plays FLIP. So app changes animate too, and a host that refuses the change moves nothing.
- The old value goes back BEFORE any layout read: fewer rows would clamp `scrollTop`.
- Anchor: item between the fingers → focused → first visible. A grid at its beginning without a pinch point stays there.
- `onAction(key)`: `activate` (host's click) opens while nothing is selected, else toggles. Enter = action (its native click is prevented), Space = toggle: `keys.ts` remembers Space for the click that follows (`takeSpace`). A screen reader's click = a tap. Without `onAction` both keys toggle through the native click.
- ↑ / ↓: nearest item of the next row by `offsetLeft` / `offsetTop` (`standOf`: no transforms, so also right during the move), whatever stands between the rows. Never `at ± columns`.
- FLIP moves everything with a place (`placedOf`: disabled items and headings too); a sweep and the keys see only `itemsOf`.
- Tab stops: all items until the first focus, then one.

## Tests

- `../tests/select-grid.browser.test.tsx`; ui `libs/ui/tests/select-grid{,.server}.test.tsx`; cold first sweep on a production page: ui-docs examples `select-grid-*`.
