# libs/cdk/pull-to-refresh

> **Keep this file current:** ALWAYS update this CLAUDE.md in the same change whenever code in this directory changes (APIs, layout, commands, invariants, gotchas).

`@rivetjs/cdk/pull-to-refresh`: `attachPullToRefresh(root, options)` → `{ isRefreshing, refresh, setRefreshing, press, cancel, destroy }`. Base = `../gestures`. ui = `@rivetjs/ui/pull-to-refresh`. Spec `docs/design/specs/2026-12-23-touch-components-design.md`.

## Files

| File          | What                                                               |
| ------------- | ------------------------------------------------------------------ |
| `types.ts`    | options, controller                                                |
| `attach.ts`   | the pull, the mark, loading. Start here                            |
| `arrivals.ts` | rows that come in on top: by how much they push the first one down |

## Markup

```
[data-pull-to-refresh]          the scroll container, or inside of one, or a part of the page
  [data-pull-indicator]         28 px high, 16 px from the top, any width; gets --pull-progress
  [data-pull-content]           above it: what moves
```

- State on the root: `data-pulling` (first move until at rest: `will-change`), `data-armed`, `data-refreshing` (also from the server: CSS then holds the content at 60 px).
- `--pull-progress` is on the indicator, not on the root: an inherited variable on the root would restyle the whole list on every frame. Everything else uses `onProgress`, or `onArmedChange(isArmed)` for the mark alone.

## Numbers

- List = 0.6 × finger up to 60 px, then resistance (70 px limit). Armed at 56 px = progress 1, back at 46. Waits at 60.
- Let go while armed, but disabled or cancelled (`pointercancel`) in the meantime: goes back, never loads.

## Invariants

- Scroll container = first `overflow-y: auto | scroll` from the root outwards, else the page; looked up per press.
- Two ways into a pull (user, 2026-12-25: down and up again in one swipe has to pull). Everything at its top at the press and the finger goes down: `attachDrag`. The finger scrolled first, or landed on a scrolled list: `watch`, by touch events on the pressed element, because the browser cancels the pointer when it scrolls but goes on sending the touch (not cancelable).
- `watch` = `pullOn` of `gestures/pull-on.ts` (shared with `layered-card`): `edge` = place of the finger where the list is at its top; the pull is the way beyond it, so nothing jumps. Safari reports `scrollTop` before the move of the event, Chrome after it. `overscroll-behavior-y: none` inline while the finger goes down (no rubber band under our own pull), back when it turns or lifts; the lower end keeps its band, and nothing is switched off while the list is over its end (`isBeyond`): Safari would leave it hanging there; a page too short to scroll is over its end at once.
- Turning round while pulled: Safari scrolls on only when the finger is back at `edge`. Chrome scrolls at once: there the list gets `overflow-y: hidden` while pulled (`HOLD`), taken off in the same touch. Not on iOS: there it ends the scroll for good.
- Not the native rubber band with an indicator at a negative `top`: Android has none, `overflow: clip` of the root cuts it, and it cannot stay open while loading.
- `onRefresh` settles → done, whatever the result; a rejection stays unhandled for the app. `isRefreshing` (getter) true at that moment keeps the indicator until `setRefreshing(false)`.
- Arrivals: `MutationObserver` while busy and on the way back. First row moved down by N → the content moves up by N in the same frame and springs on, so old rows do not jump. A resumed list may rebuild its rows on the first write: the row is then found by its text.
- At rest there is no inline transform (`position: fixed` inside the list).

## First touch on a cold page

- `touch-action: pan-x pan-down` decides before any script: only Chromium knows it, and only where `scroll-state(scrollable: top)` can say that the list is at its top (133+). Elsewhere the first pull from rest only loads the code; from the second touch on `claimTouch` does it. A first touch that scrolls down and back up does pull (simulator, 2026-12-25).

## Tests

- `../tests/pull-to-refresh.browser.test.tsx`, `../tests/pull-to-refresh-interrupted.browser.test.tsx`; ui `libs/ui/tests/pull-to-refresh{,.server}.test.tsx`; real touch: ui-docs examples `pull-to-refresh-*`.
