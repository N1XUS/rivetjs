# libs/cdk/zoom-tile

> **Keep this file current:** ALWAYS update this CLAUDE.md in the same change whenever code in this directory changes (APIs, layout, commands, invariants, gotchas).

`@rivetjs/cdk/zoom-tile`: `attachZoomTile(tile, options)` → `{ isOpen, open, close, click, press, cancel, destroy }`; pure `pinchPose` / `zoomPose` / `bigPose` / `mixPose` (`pose.ts`). ui = `@rivetjs/ui/zoom-tile`. Spec `docs/design/specs/2026-12-24-small-components-design.md`.

## DOM contract

- `[data-zoom-tile data-zoomed]` > `[data-zoom-content data-near]`, `[data-zoom-handle]` (button over it, `touch-action: pan-x pan-y`), optional `[data-zoom-overlay hidden]`.
- The overlay moves into the layer with the content, is shown (fade as the backdrop) only while it stays big, inert otherwise. Its controls are the only targets in it: anything else closes. Tab goes round handle ↔ its focusables; a blur into it does not close; the focus goes back to the handle.
- Away: the content element itself sits in `[data-zoom-layer data-open]` > `[data-zoom-backdrop]` at the end of the body; the tile keeps its size (inline `width` / `height` of the app come back in `land()`). Inherited font, color, corners are copied (`INHERITED`); selectors that need the tile as ancestor do not match there; an `<iframe>` reloads.

## Invariants

- One finger scrolls the page; the second one, whenever it comes, lifts the content. `touchmove` is prevented from then on.
- A pose is relative to where the tile is, top left corner as origin. What is between the fingers stays between them. Below 1 and above `maxScale` it resists.
- `land()` also runs on `destroy()` while big: the tile may be empty already, so the place is looked up among its children.
- Goes home to where the tile is at that moment (page may scroll meanwhile); caught on its way it goes on from there.
- Stays big only after double tap / double click (320 ms) / key. Closes on Escape, backdrop, a scroll that moved the tile (a late event of an earlier one does not count), resize, blur of the handle, pulled down.
- Taps of a finger are counted from `pointerdown` / `pointerup` (moved ≤ 10 px): Safari sends no `click` for the first of two quick taps. A click within 500 ms after a counted tap is not counted again.
- Trackpad: Safari `gesture*` events, elsewhere wheel with `ctrlKey`; the end of a wheel pinch = 180 ms without one.

## Tests

- `../tests/zoom-tile.browser.test.tsx`; ui `libs/ui/tests/{zoom-tile,small-set,small-set.server}.test.tsx`; examples `zoom-tile-*`. Two real fingers: iOS simulator `touch2_path`.
