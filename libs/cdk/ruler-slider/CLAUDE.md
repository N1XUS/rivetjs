# libs/cdk/ruler-slider

> **Keep this file current:** ALWAYS update this CLAUDE.md in the same change whenever code in this directory changes (APIs, layout, commands, invariants, gotchas).

`@rivetjs/cdk/ruler-slider`: `attachRulerSlider(root, options)` → `{ value, show, input, refresh, press, cancel, destroy }` + pure `rulerSpan` / `rulerValue` / `rulerIndex` / `rulerSteps` (server markup). Base = `../gestures`. ui = `@rivetjs/ui/ruler-slider`. Spec `docs/design/specs/2026-12-23-touch-components-design.md`.

## Files

- `scale.ts` value ↔ mark, which marks are in the page. `attach.ts` gesture, glide, tape. `digits.ts` geared digits.

## DOM contract

- `[data-ruler-slider]` > optional `[data-ruler-value] > [data-ruler-number]` (centred group); `[data-ruler-scale]` ⊃ `[data-ruler-tape data-base]` > `[data-ruler-minor]`, `[data-ruler-major]` (`data-from` / `data-to`), `[data-ruler-label]`…; `input[type=range]`.
- Positions are CSS variables counted in marks from the needle: `--from` + `--marks` on strips, `--at` on labels. CSS turns them into pixels, so the gap lives only in CSS; the controller reads it back from the width of the minor strip minus `--ruler-line`.
- `data-active` on the root while it moves.

## Invariants

- Rests on a mark, always: also after a caught glide without a drag, a cancelled finger (goes back) and a form reset.
- Tape = visible part ± 700 px, rebased around `data-base`; a longer way than 1400 px is cut. 100 000 marks cost the same as 100.
- Springs: glide 36/11.5 to the mark nearest to `x + 0.32 s · v`, ends 120/20, keys and outside values 320/32.
- `onChange` per mark that passes; keys report the new value at once and once. `show()` never reports and is ignored while a finger, glide or key moves the ruler.
- Digits: `rollNumber` (`../text-transition`) rolls to a target in its own time and has no position to set, so it cannot follow a finger. Shared with it: the stage (`stage.ts`), mask and look. Gear: still within 20 % of a mark, smoothstep between.
- The number centres in its group; while it gets longer only a transform keeps the middle.

## Tests

- `../tests/ruler-slider.browser.test.tsx`; ui `libs/ui/tests/ruler-slider.server.test.tsx`; cold first flick on a production page: ui-docs examples `ruler-slider-*`.
