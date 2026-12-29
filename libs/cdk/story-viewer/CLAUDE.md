# libs/cdk/story-viewer

> **Keep this file current:** ALWAYS update this CLAUDE.md in the same change whenever code in this directory changes (APIs, layout, commands, invariants, gotchas).

`@rivetjs/cdk/story-viewer`: `attachStoryViewer(layer, options)` → `{ place, isOpen, isPaused, open, close, step, setPaused, press, cancel, destroy }`. The caller renders pages (`onMove`, `onNeighbour`). ui = `@rivetjs/ui/story-viewer`. Spec `docs/design/specs/2026-12-24-small-components-design.md`.

## Files

| File             | What                                                                 |
| ---------------- | -------------------------------------------------------------------- |
| `types.ts`       | place, options, controller                                           |
| `attach.ts`      | the states: open, close, step, another person. Start here            |
| `face-flight.ts` | the frame out of the face and back: measuring, one spring            |
| `opening.ts`     | the four boxes that cut the frame round, transforms only             |
| `slide.ts`       | from one person to the next, by itself or under a finger             |
| `clock.ts`       | the time of a picture, and the reasons to stand still                |
| `fingers.ts`     | tap, rest, drag aside, pull down → actions                           |
| `open-page.ts`   | keys, wheel and the rest of the page while it is open                |
| `labels.ts`      | fades what lies over the pictures                                    |
| `parts.ts`       | finds the parts by attribute; a page is searched once, not per value |

## Markup

```
[data-story-viewer]                fixed to the window; gets data-open
  [data-story-veil]                behind a frame that does not fill the window, optional
  [data-story-mover]               gets the way to a face outside of the frame
    [data-story-frame]             role=dialog, tabindex=-1, overflow hidden, touch-action none; gets data-held (a finger rests)
      [data-story-pages]
        [data-story-page="index"]  one person; two while one gives way to the next; gets data-loading
          [data-story-picture]     data-current on the one that shows
          [data-story-bar]         data-current on the one that fills, inside an element that cuts it off; optional
      [data-story-labels]          fades with a resting finger and on the way back; any number, anywhere in the frame
```

`faceOf(story)` = trigger; `[data-story-face]` in it = the round part the frame is cut from. Links, buttons and fields in the frame keep their presses and keys.

## Invariants

- Way out of the face = one spring (`face-flight.ts`): circle → frame, pages scaled 0.3 → 1 around the face; frame opacity ≤ 0.999 on the way (Chromium leaves out the page behind the round corners of something opaque); `mover` covers a face outside of the frame (wide windows). Where the frame rests = `offsetLeft` / `offsetTop` added up to the layer, never its rectangle (the way is in it).
- Clock = WAAPI on the bar, stopped by a set of reasons (`held`, `user`, `hidden`, `loading`, `moving`, `typing`); runs only when the set is empty. No bar: an animation without a target. Reduced motion: no clock.
- `turn` in `clock.ts` drops answers of pictures that are gone (load, finish).
- A press shorter than 220 ms is a tap (left 30 % back, else on), longer is a look. Buttons in the frame are never part of a gesture.
- The neighbour page exists only while one gives way to the next; `onSeen` when a person is left, also on close.
- `open(same)` while closing turns around; `open(other)` while open slides to that person (any distance, one slide).
- `typing` = an editable of the frame has the focus (`focusin` / `focusout`, read again at every picture: a field that leaves with its picture sends nothing). A press while typing only moves the focus to the frame.
- `[data-story-labels]` inside another one is left out of the fade (opacity would be squared).
- No face: opens from the middle, focus back to `holderOf` at the opening.
- `openingOf` moves the children of the frame into its boxes: nothing that comes and goes may be a direct child (ui: `.story-viewer__over`).
- A pull down while the next person still comes keeps that slide going; closing finishes it first, so the frame goes into the face of the one who comes.
- The dark behind the pictures belongs to `pages`, which is cut with them, never to the frame around: there it would show as a rectangle (ui css).
- Per value of a spring or a finger: no search, no computed style. Reading direction = once per slide.
- The clock waits at most 120 frames for the app to draw a picture (a person without pictures).

## Tests

- `../tests/story-viewer.browser.test.tsx`; ui `libs/ui/tests/small-set{,.server}.test.tsx`; examples `story-viewer-*`; content of the app, parts, `openStory`: `libs/ui/tests/story-viewer.test.tsx`.
