# libs/cdk/slide-to-confirm

> **Keep this file current:** ALWAYS update this CLAUDE.md in the same change whenever code in this directory changes (APIs, layout, commands, invariants, gotchas).

`@rivetjs/cdk/slide-to-confirm`: `attachSlideToConfirm(root, options)` → `{ state, key, blur, confirm, show, reset, press, cancel, destroy }`. Base = `../gestures`. ui = `@rivetjs/ui/slide-to-confirm`. Spec `docs/design/specs/2026-12-23-touch-components-design.md`.

## Files

| File            | What                                                                        |
| --------------- | --------------------------------------------------------------------------- |
| `attach.ts`     | `attachSlideToConfirm`: puts the pieces below together. Start here          |
| `thumb.ts`      | drag, tap, keys and the springs of the thumb                                |
| `thumb-pose.ts` | what stands where when the thumb is at a place                              |
| `letters.ts`    | the words as single letters while something moves                           |
| `answer.ts`     | idle → waiting → done, the promise of the app, a failure, the reset         |
| `circle.ts`     | the bar closes to a circle and opens again                                  |
| `bar.ts`        | the start, end and width that all of them share; begins and ends a movement |
| `parts.ts`      | finds the parts                                                             |
| `keys.ts`       | which key means what                                                        |
| `feedback.ts`   | tick in the hand, shake after a failure                                     |
| `types.ts`      | types                                                                       |

## DOM contract

- `[data-slide-to-confirm]` > two `[data-slide-half=left|right]` windows with one full bar each; `[data-slide-label] > [data-slide-text]`; `[data-slide-hint]`; `[data-slide-glow]` (optional); `[data-slide-fill]`; `[data-slide-action]`; `[data-slide-thumb]` (`role="slider"`); `[data-slide-result] > [data-slide-result-label]`. Only the thumb and the halves are required; parts are looked up again at the start of each movement (`findParts`).
- `[data-slide-text]` = plain words only. Without it the label is content of the app: moved and faded as a whole (`bar.whole`), nothing inside written.
- State on the root: `data-state="waiting|done"` (absent = idle), `data-active` (from the first move until at rest: `will-change` belongs here), `data-near` (letting go confirms), `data-failed`, `--slide-progress` with `onProgress`.

## Invariants

- Confirm mark = 92 % of the way. Keyboard = 20 % steps; Enter / Space confirm only past the mark.
- Transform and opacity only. The bar closes to a circle by its two halves sliding under still windows, never by width.
- Letters: a `[data-slide-letters]` layer over the hidden text, made at the first move and removed at rest. The label itself stays one text node (names, translation, copy).
- The action label is centred on the part already slid over, not on the bar.
- `show(state)` = same movement without `onConfirm`; `waiting` then has no end of its own. Any call drops the answer of a promise still open (`run` in `answer.ts`).
- `valueText` default is English: ui always passes its own.
- `onConfirm` runs synchronously in the pointerup / keydown: share, payment and clipboard calls need the user activation.
- Waiting shows at least 450 ms: a faster answer would only flicker.
- A tap on the thumb makes it hop: shows the way, confirms nothing.
- Focus leaving a half-slid thumb takes it back.

## Tests

- `../tests/slide-to-confirm.browser.test.tsx`; ui `libs/ui/tests/slide-to-confirm{,.server}.test.tsx`; cold first swipe on a production page: ui-docs examples `slide-to-confirm-*`.
