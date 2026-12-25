# libs/cdk/swipe-back

> **Keep this file current:** ALWAYS update this CLAUDE.md in the same change whenever code in this directory changes (APIs, layout, commands, invariants, gotchas).

`@rivetjs/cdk/swipe-back`: `attachSwipeBack(root, options)` → `{ isOpen, progress, open, close, back, press, cancel, destroy }`. Base = `../gestures`. ui = `@rivetjs/ui/swipe-back`. Spec `docs/design/specs/2026-12-23-touch-components-design.md`.

## DOM contract

- `[data-swipe-back]` > `[data-swipe-back-under]`?, `[data-swipe-back-dim]`?, `[data-swipe-back-page]` > `[data-swipe-back-layer]`* (`data-shift` `-38%` / `24px`, `data-grow`, `data-fade`: values at progress 1).
- State on root: `data-open`, `data-swiping` (from the first move until rest: `will-change`, shadow), `--swipe-back-progress` (0 covers, 1 gone; always).
- Resting CSS: root `overflow: clip`; page `touch-action: pan-y`; hidden page `visibility: hidden` when not `data-swiping`.

## Invariants

- Commit: `x + v · .15 > .45`, spring 260 / 32, one value `x` poses page, under (−25 %), dim (.18), layers.
- No transform at rest (`rest()`): fixed / sticky inside the page keep working.
- `onBack` after the page crossed the edge, once. Then: `isOpen` given + true → comes back; no `isOpen` → content swapped by the app, page put back without movement after the promise.
- Not started from: beyond `startArea`, `[role=slider]`, `[data-swipe-actions]`, a sideways scroller that is not at its start.
- `close()` = the app closed it. A router empties the page < 50 ms before or right after: removed nodes are put back (`putBack`, MutationObserver on the page) until rest or the next `open()`; else a blank page leaves on the browser's back button (2026-12-24).
- `inert` on the covered / gone page; focus goes to what opened it. Focus moves only when it was inside the page or nowhere.
- No router import. Router use = ui-docs example `swipe-back-router` (real routes `apps/ui-docs/src/routes/demo/walks`).

## Tests

- `../tests/swipe-back.browser.test.tsx`; ui `libs/ui/tests/swipe-back.server.test.tsx`; cold: ui-docs `swipe-back-*`.
