# libs/cdk/scenes

> **Keep this file current:** ALWAYS update this CLAUDE.md in the same change whenever code in this directory changes (APIs, layout, commands, invariants, gotchas).

`@rivetjs/cdk/scenes`: `attachScenes(root, options)` → `{ scene, isMoving, go, press, cancel, destroy }`. Base = `../gestures`. ui = `@rivetjs/ui/live-pill`. Spec `docs/design/specs/2026-12-23-touch-components-design.md`.

## Files

| File                            | What                                                                                          |
| ------------------------------- | --------------------------------------------------------------------------------------------- |
| `types.ts`                      | options, controller; what is seen now (`Seen…`), what is on its way (`Moving…`, `Going`)      |
| `attach.ts`                     | puts it together: `go`, scenes and parts that come and go, controller                         |
| `parts.ts`                      | finds scenes and parts, `show(name)`, `measure()`                                             |
| `change.ts`                     | one change: `prepare` → `run` → `settle`; what a finger holds (`hold`, `followShare`, `draw`) |
| `seen-part.ts`, `seen-items.ts` | what is on screen now, with its speed: at rest and in the middle of a change                  |
| `part-plan.ts`                  | way of a shape: edge that stays, drop in the neighbour, shadows                               |
| `plan.ts`                       | way of the items in a box: arrive, travel, leave                                              |
| `stage.ts`                      | takes elements out of the layout, lists the layers                                            |
| `item-layers.ts`, `surface.ts`  | how items and shapes are drawn from the tracks; drop filter                                   |
| `flight.ts`                     | springs → keyframes, colors, clock                                                            |
| `wardrobe.ts`                   | inline styles that are only there while something moves                                       |
| `tracks.ts`                     | springs per property (`FEELS`: grow / shrink), sampling, finger share (`held`)                |
| `measure.ts`                    | reads a laid-out scene; only at the start of a change                                         |
| `pulls.ts`                      | a finger between two scenes                                                                   |
| `progress.ts`, `sizes.ts`       | `onProgress`; content that changes its size                                                   |
| `focus.ts`, `words.ts`          | focus of what is going → its counterpart; live region                                         |

## Markup

| Attribute                                       | On                                                                                              |
| ----------------------------------------------- | ----------------------------------------------------------------------------------------------- |
| `data-scenes`, `data-scene="name"`              | the root, and the scene on show                                                                 |
| › `data-scenes-shapes`                          | empty; shapes are drawn here while they move                                                    |
| › `data-scene-part`                             | one shape; two parts split and join like drops. `data-scene-pull="from to"`: can be pulled      |
| › › `data-scenes-clip` › `data-scenes-clip`     | two boxes that cut off what is outside                                                          |
| › › › `data-scene-name="live open"`             | a scene, laid out as it looks at rest; the others have `hidden`. `data-scene-label` = its words |
| › › › › `data-scene-press`                      | button over the whole scene, optional                                                           |
| › › › › `data-scene-item="name"`                | same name in two scenes = one thing that travels                                                |
| › › › › `data-scene-box` › `data-scene-surface` | item that changes shape: its surface, and more items next to it                                 |
| › `data-scenes-status`                          | live region, optional                                                                           |
| written on the root / part                      | `data-moving`; `--scene-progress`                                                               |

## Invariants

- One layout per change (`prepare`). Per frame: compositor only, `transform` + `opacity` keyframes. Exceptions, main thread, 320 ms: `background-color` / `border-radius` when they differ.
- At rest nothing stays on elements: `undress()` puts back every inline value `dress()` replaced (`wardrobe.ts`). New inline style = through `dress`. Direction of the root is read once, before the first write (`stage`).
- Width / height / radius never scale a box with content: `surfaceLayers` draws the shape, two counter-moving clip boxes (`[data-scenes-clip]` ×2) cut the content.
- A change lays the page out once, computes every spring, plays the whole change off the main thread. `Track` = value + speed + spring. Interrupt = `look()` reads value and speed off the running flight (its own `currentTime`), plans from there.
- Item belongs to the edge it sits near (`hang`); shape overshoot carries it.
- Same name: same `signature` → new copy takes over at frame 0; other → turns into it; two pictures → only the upper one fades (`covered`). Box (`data-scene-box`) with other aspect / colour → stretches, children travel on their own.
- Clip boxes are larger than the shape: the outer one reaches to the side the page can not scroll to (LTR left, RTL right; RTL scenes get a counter layer).
- An item without size is not measured (NaN scale).
- Leaving fade faster than closing shape: content clip has square corners.
- Content of the scene on show changes its size (`ResizeObserver` on scenes + items, `watch`): at rest `resize(last)` — parts pinned to the old size for one layout, so `placeOf(root)` is where a centred root was; in flight items tell (scene has a fixed size): `isOutdated` → `prepare(look())` again. Not while a finger holds (`isHeld`), `settle` catches that.
- Same element before and after (`isItself`): scale stays what is drawn, the start edge of its words (`isRtl`: the right one) and its top are what is tracked, or a shorter text would jump by half the difference. Its own width / height is news in it, not a way to go.
- A child must not animate its own width in a scene: ui `live-pill.css` turns that of `[data-text-stage]` parents off (`!important` beats animations).
- Parts and scenes may come and go (`refresh()` in `attach.ts`: at attach, before each `go`, and from the `arrivals` `MutationObserver`): a new scene is hidden unless it is its turn, observed for size, its lazy pictures load; a pull is attached per part (`drags`); what left is dropped. A scene asked for before it was there → `go(scene, true)` when it arrives. The scene on show was removed → its last measured shape is where the next one starts.
- Goo filter only while a part splits off or joins; costs paint per frame.
- Pull: `share` 0..1 of way = max(60, |Δh|), commit `share + v · .12 > .45`; release = ordinary change from what is seen.

## Limits

- Scene background: opaque, one colour. No borders, no margins on scenes.
- Names of items unique per scene (a second one counts as unnamed).

## Tests

- `../tests/scenes.browser.test.tsx`; ui `libs/ui/tests/live-pill.server.test.tsx`; cold: ui-docs `live-pill-*`.
- The clock of a change is the first shape animation, kept by reference: Safari rounds the duration `getTiming()` returns, so a search by duration found none and the change ended at once.
