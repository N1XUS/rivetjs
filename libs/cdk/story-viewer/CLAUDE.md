# libs/cdk/story-viewer

> **Keep this file current:** ALWAYS update this CLAUDE.md in the same change whenever code in this directory changes (APIs, layout, commands, invariants, gotchas).

`@rivetjs/cdk/story-viewer`: `attachStoryViewer(layer, options)` → `{ place, isOpen, isPaused, open, close, step, setPaused, press, cancel, destroy }`. The caller renders pages (`onMove`, `onNeighbour`). ui = `@rivetjs/ui/story-viewer`. Spec `docs/design/specs/2026-12-24-small-components-design.md`.

## DOM contract

- `[data-story-viewer]` > `[data-story-veil]`, `[data-story-mover]` > `[data-story-frame data-held]` > `[data-story-pages]` > `[data-story-page="index" data-loading]` ⊃ `[data-story-picture data-current]`, `[data-story-bar data-current]`; `[data-story-labels]` = what fades out with a resting finger and on the way back.
- `faceOf(story)` = trigger; `[data-story-face]` in it = the round part the frame is cut from.

## Invariants

- Way out of the face = one spring: `opening.ts` (four nested `overflow: clip` boxes, each pushed in from one corner, transforms only, no box of their own at rest) circle → frame, pages scaled 0.3 → 1 around the face; frame opacity ≤ 0.999 on the way (Chromium leaves out the page behind the round corners of something opaque); `mover` covers a face outside of the frame (wide windows). Where the frame rests = `offsetLeft` / `offsetTop` added up to the layer (`mover` stands in the middle there), never its rectangle (the way is in it).
- Clock = WAAPI on the bar, stopped by a set of reasons (`held`, `user`, `hidden`, `loading`, `moving`); runs only when the set is empty. Reduced motion: no clock.
- `turn` drops answers of pictures that are gone (load, finish).
- A press shorter than 220 ms is a tap (left 30 % back, else on), longer is a look. Buttons in the frame are never part of a gesture.
- The neighbour page exists only while one gives way to the next; `onSeen` when a person is left, also on close.
- `open(same)` while closing turns around.

## Tests

- `../tests/story-viewer.browser.test.tsx`; ui `libs/ui/tests/small-set{,.server}.test.tsx`; examples `story-viewer-*`.
- A pull down while the next person still comes keeps that slide going; closing finishes it first, so the frame goes into the face of the one who comes.
- The dark behind the pictures belongs to `pages`, which is cut with them, never to the frame around: there it would show as a rectangle (ui css).
