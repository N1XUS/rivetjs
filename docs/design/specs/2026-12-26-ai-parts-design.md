# AI parts: model picker, context meter, artifact, selection actions

Mock: `.artifacts/ui-components/ai2/` (approved 2026-12-26). Six siblings: `2026-12-26-work-design.md`.

## What is reused

| Part | Made of | New |
| --- | --- | --- |
| `EffortSlider` | `Slider` (drag, snap, keys, RTL), `TextSwap`, `Chip` look | light of the last level: `@rivetjs/cdk/effort-slider` on `@rivetjs/cdk/effects/sparks` |
| `ModelPicker` | `Popover`, `ListBox`, `Button`, `EffortSlider`, `Switch`, `TextSwap` | state of the three, the row for an option |
| composer border | `BorderBeam` | `look="line"`: one crisp ring that turns, CSS alone |
| `ContextMeter` | `Popover`, `ProgressCircle`, `Button`, `AnimatedNumber` / `TextSwap`, `utils/list-motion` | sums, bar of parts |
| `ArtifactCard` | `reshaper` and `focus` of `@rivetjs/cdk/gestures`, `CloseButton` | moving one element into a frame: `@rivetjs/cdk/artifact-card` |
| `SelectionActions` | `springValue`, `Button`, bar look of `Toolbar` | sentence under a press, highlight, place of the bar: `@rivetjs/cdk/selection-actions` |
| Streamed answers | `@rivetjs/reactivity/store`; examples: `Card`, `Skeleton`, `TextField`, `Table` | `@rivetjs/cdk/streamed-data` |

## EffortSlider

- Levels are data (`{ id, label, hint, badge, tone }`), value = the id. Slider runs 0 … n − 1.
- Parts: `Header` (`Label`, `Value`, `Badge`), `Track` (`Star` per level below the last, `Thumb`), `Hint`. Children replace all, defaults are the same parts.
- `tone="warning"`: the colour of the line fades to amber in place. `tone="ultra"`: a gradient covers the line from the thumb, dots become stars, sparks, dust, a shine.
- Sparks and dust start on a change by a person only; an already chosen ultra level draws its colours without them.

| From → to | Stays | Leaves | Comes | Order, ms | Halfway |
| --- | --- | --- | --- | --- | --- |
| level → level | line, thumb under the finger | word and hint blur up; badge shrinks 110 | new word; badge grows 200 | word 0, badge 70 | word goes on from where it is |
| → warning | everything | accent | amber, in place | 220 | transition turns |
| → ultra | line | dots | gradient out of the thumb 300, stars from the thumb on, sparks 18, dust 420 | 0 / 60 / 300 | gradient goes back into the thumb |
| ultra → lower | line | gradient into the thumb, stars drop one by one 28 apart, dust 420 | accent below it, at once | 0 | same |
| at rest on ultra | all | | | dust only, stands out of view | |
| less motion | all | | colours and words at once, no sparks, no dust | | |

## Who writes the page

| Element | Text by | Attributes, style by | App's own content |
| --- | --- | --- | --- |
| value, hint | `TextSwap` | ui | app's content stays |
| badge | binding | ui, CSS | app's content stays |
| thumb, fill | – | cdk slider | child of the thumb is the app's |
| star, thumb, shine | – | cdk effort-slider animates, writes no attribute | shape = first `svg` inside |
| layers for sparks and dust | – | cdk, in the ground | – |

## ModelPicker

- State: `model`, `effort`, `isOpen`, each controllable; `levels={null}` = no effort.
- Panel stays open after a pick (effort is often changed next). Panel width = its content.
- Row mark: `selectionMark`, `note()` before the choice changes, `go()` after; module loaded when the panel opens.
- `Flag` keeps its place at width 0 in the button, so the words beside it are pushed, not redrawn.

## ContextMeter

- Data in: `parts` (own `tokens` or sum of `items`), `limit`, `warnAt` (share), `cleanupAt` (tokens). Everything else is worked out in one place (`ContextMeterState`).
- Change order: the part that changed, then the free rest. Digits one way, with the value.
- `onCleanup` may return a promise: "Cleaning up" until it settles, then what was freed = used before − used after.
- Ring in the button has its own pale track: the theme's track is the colour of a grey button.

## ArtifactCard

- One element, moved: `moveBefore`, else `append` and focus put back. No copy, no hand-over.
- Leaves its place without: inherited font and colour (carried by cdk), CSS variables of the card (named in `carries`).
- Body keeps its padding in `open` and `closing`: `reshaper` keeps the box of a part that stays, not its first line.
- No `ArtifactCard.Frame` = whole window, layer in `body`.

## SelectionActions

- Text is never touched: CSS custom highlight, else a real selection.
- Tolerance of a press = half a line height, so the gap between two lines belongs to the nearer sentence.
- Picked sentence = block + number, not words: follows text that an action changes.
- Actions are the app's. Nothing is built in, no model is assumed.

## Streamed data

- Transport and parser = `tetra-stream` (user's library), adapter takes its batches by shape: no dependency in cdk.
- Status per field (`isComplete`), because half a value can look whole (`ivo@example.co`).
- Broken stream keeps what came. Continue after `sequence`.
