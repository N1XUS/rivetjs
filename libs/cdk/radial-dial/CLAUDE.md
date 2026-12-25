# libs/cdk/radial-dial

> **Keep this file current:** ALWAYS update this CLAUDE.md in the same change whenever code in this directory changes (APIs, layout, commands, invariants, gotchas).

`@rivetjs/cdk/radial-dial`: `attachRadialDial(root, options)` → `{ value, show, input, refresh, wave, press, cancel, destroy }` + pure `dialMarks` / `dialAngle` / `dialDigits` / `dialSteps` / `dialValue` / `dialIndex` / `markNear` / `markLit` (server markup). Base = `../gestures`; value ↔ step from `../ruler-slider/scale.ts`. ui = `@rivetjs/ui/radial-dial`. Spec `docs/design/specs/2026-12-24-small-components-design.md`.

## Files

- `scale.ts` angles, marks, places of the number. `attach.ts` turn, flight, tap, keys, wave. `digits.ts` changed digit slides (9 px, 150 ms); less when steps come faster than that, or the digit stays pale.

## DOM contract

- `[data-radial-dial]` > `[data-dial-wheel]` (`touch-action: none` on what can be grabbed) ⊃ `[data-dial-mark data-at]`…, `[data-dial-knob]`, `[data-dial-number]` > `[data-dial-place]`… + `[data-dial-small]`, optional `[data-dial-middle]`…; `input[type=range]`.
- Written: `--near`, `--lit` (0 to 1) on marks, `--empty` on the number, `transform` on the knob, `data-active` / `data-held` on the root.

## Invariants

- 300° sweep, clockwise = more, also RTL.
- Turn = change of `atan2` × min(1, r / (0.44 · R))², per coalesced event: near the middle a small move stays small. Past an end `resist`, 25° at most.
- Release: `dialFlight` = friction `exp(-2.6 t)` down to 45° / s, then a spring to the nearest step, sampled up front → `springValue.to({ samples })`. Knob = keyframes; marks and digits follow per frame.
- `[data-dial-middle]`: a press there belongs to the page (scroll) or to what lies in it, it only stops a glide. `touch-action` of a parent holds for its children: then the wheel itself must stay `auto`.
- Tap outside 0.62 R glides there (140 / 24), inside only stops. Rests on a step, always.
- `onChange` per step that passes; `show()` never reports, ignored while something turns the dial.
- A mouse press focuses the input with `focusVisible: false`: no ring under the pointer, keys work after it.

## Tests

- `../tests/radial-dial.browser.test.tsx`; ui `libs/ui/tests/radial-dial.server.test.tsx`; cold first turn: ui-docs examples `radial-dial-*`.
