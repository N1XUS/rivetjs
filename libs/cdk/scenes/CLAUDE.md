# libs/cdk/scenes

> **Keep this file current:** ALWAYS update this CLAUDE.md in the same change whenever code in this directory changes (APIs, layout, commands, invariants, gotchas).

`@rivetjs/cdk/scenes`: `attachScenes(root, options)` → `{ scene, isMoving, go, press, cancel, destroy }`. Base = `../gestures`. ui = `@rivetjs/ui/live-pill`. Spec `docs/design/specs/2026-12-23-touch-components-design.md`.

## Files

| File         | What                                                                           |
| ------------ | ------------------------------------------------------------------------------ |
| `attach.ts`  | DOM contract (header), staging, flight, pull, focus, live region, resize       |
| `plan.ts`    | seen now → next scene: which tracks, how each element is drawn                 |
| `tracks.ts`  | springs per property (`FEELS`: grow / shrink), sampling, finger share (`held`) |
| `measure.ts` | reads a laid-out scene; only at the start of a change                          |
| `surface.ts` | rounded box of 4 discs + 2 bands (transform only), drop filter                 |

## Invariants

- One layout per change (`prepare`). Per frame: compositor only, `transform` + `opacity` keyframes. Exceptions, main thread, 320 ms: `background-color` / `border-radius` when they differ.
- At rest nothing stays on elements: `undress()` puts back every inline value `dress()` replaced. New inline style = through `dress`.
- Width / height / radius never scale a box with content: `surfaceLayers` draws the shape, two counter-moving clip boxes (`[data-scenes-clip]` ×2) cut the content.
- `Track` = value + speed + spring. Interrupt = `look()` reads value and speed off the running flight (its own `currentTime`), plans from there.
- Item belongs to the edge it sits near (`hang`); shape overshoot carries it.
- Same name: same `signature` → new copy takes over at frame 0; other → turns into it; two pictures → only the upper one fades (`covered`). Box (`data-scene-box`) with other aspect / colour → stretches, children travel on their own.
- Clip boxes are larger than the shape: the outer one reaches to the side the page can not scroll to (LTR left, RTL right; RTL scenes get a counter layer).
- An item without size is not measured (NaN scale).
- Leaving fade faster than closing shape: content clip has square corners.
- Content of the scene on show changes its size (`ResizeObserver` on scenes + items, `watch`): at rest `resize(last)` — parts pinned to the old size for one layout, so `placeOf(root)` is where a centred root was; in flight items tell (scene has a fixed size): `isOutdated` → `prepare(look())` again. Not while a finger holds (`isHeld`), `settle` catches that.
- Same element before and after (`isItself`): scale stays what is drawn, the start edge of its words (`isRtl`: the right one) and its top are what is tracked, or a shorter text would jump by half the difference. Its own width / height is news in it, not a way to go.
- A child must not animate its own width in a scene: ui `live-pill.css` turns that of `[data-text-stage]` parents off (`!important` beats animations).
- Goo filter only while a part splits off or joins; costs paint per frame.
- Pull: `share` 0..1 of way = max(60, |Δh|), commit `share + v · .12 > .45`; release = ordinary change from what is seen.

## Limits

- Scene background: opaque, one colour. No borders, no margins on scenes.
- Names of items unique per scene (a second one counts as unnamed).

## Tests

- `../tests/scenes.browser.test.tsx`; ui `libs/ui/tests/live-pill.server.test.tsx`; cold: ui-docs `live-pill-*`.
- The clock of a change is the first shape animation, kept by reference: Safari rounds the duration `getTiming()` returns, so a search by duration found none and the change ended at once.
