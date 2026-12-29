# libs/cdk/tour

> **Keep this file current:** ALWAYS update this CLAUDE.md in the same change whenever code in this directory changes (APIs, layout, commands, invariants, gotchas).

`@rivetjs/cdk/tour`: `attachTour(layer, { onMove, isAdvancingOutside })` → `{ go(target), close(), destroy }`; pure `lightOver` / `noteBeside`, `canLight`. Steps, words and who gets the focus back = the caller. ui = `@rivetjs/ui/tour`. Spec `docs/design/specs/2026-12-24-small-components-design.md`.

## Files

| File | What |
| --- | --- |
| `types.ts` | options, moves, controller |
| `attach.ts` | opens, goes to a target, follows it, closes. Start here |
| `light.ts` | the hole: its styles, its first size, how far it may leave the window |
| `note.ts` | the note: its way, its height, its words, its focus |
| `travel.ts` | one thing that goes from place to place on a spring and can be sent on halfway (light and note) |
| `place.ts` | pure: where light and note go |
| `target.ts` | what can be lit, its corners, scrolling to it, waiting until the page stands still |
| `tour-events.ts` | keys and presses beside the note → `onMove` |

## Markup

```
[data-tour]                fixed, the whole window; gets data-open
  [data-tour-light]        the hole, absolute at the top left: gets place, size and corners. The dark = `box-shadow` of the app's CSS
  [data-tour-note]         role=dialog, tabindex=-1, absolute at the top left
    [data-tour-text]       comes in again with each step, optional
    [data-tour-focus]      gets the focus, optional; while it is disabled, keys and presses beside the note do not go on either
```

- Open state must be `visibility: visible` from the first moment (no transition of `visibility` on the way in): the focus moves in the same task.

## Invariants

- Light = a box with the shape of the target, 16 px larger on every side (`lightOver(box, corners)`), `transform` + `width` / `height` / `border-radius` on one spring (`isTogether`). Until 2026-12-25 it was one round picture that was scaled: a wide row got a flat ellipse. Layout of one absolute box: 16.7 ms a frame, also with a 4× slower processor.
- A target that is scrolled away takes the light at most 60 px past the window: the dark reaches only as far as its shadow.
- Target out of sight: scroll measured first (instantly, then back), light and note fly to the place it will have while the page scrolls smoothly.
- Person scrolls / window changes: both follow at once, no spring.
- Page outside is inert; keys are caught on the document (arrows by reading direction, Escape), a press beside the note = `"next"`.

- The note takes its new height on the spring of its way (`height`, one absolute box; `box-sizing: border-box`), the buttons stay at its lower edge.
- `ResizeObserver` on the note: a size that changes by itself (picture arrives) → `place` again, at once when the note rests, on the spring when it is on its way. Not while its own height animation runs.
- `go` gives the focus to `[data-tour-focus]` (else the note) the first time, and when the note lost it (a field that went with its step). While it is disabled the note gets it, and neither the arrow key nor a press beside goes on.
- ui: a string `title` / `text` = `TextSwap`; markup or a function is replaced. Inside of the note = parts + `useTour()`, `TourStep.children` in `Tour.Content`.
- Words change in their place (ui `TextSwap`): the old text is gone before the new one can be read, both stand on the same lines.

## Tests

- `../tests/{tour,tour-interrupted}.browser.test.tsx`; ui `libs/ui/tests/{tour,tour-interrupted,small-set,small-set.server}.test.tsx`; examples `tour-*`.
