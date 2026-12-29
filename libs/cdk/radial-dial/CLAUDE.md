# libs/cdk/radial-dial

> **Keep this file current:** ALWAYS update this CLAUDE.md in the same change whenever code in this directory changes (APIs, layout, commands, invariants, gotchas).

`@rivetjs/cdk/radial-dial`: `attachRadialDial(root, options)` → `{ value, show, input, refresh, wave, press, cancel, destroy }` + pure `dialMarks` / `dialAngle` / `dialDigits` / `dialSteps` / `dialValue` / `dialIndex` / `markNear` / `markLit` (server markup). Base = `../gestures`; value ↔ step from `../ruler-slider/scale.ts`. ui = `@rivetjs/ui/radial-dial`. Spec `docs/design/specs/2026-12-24-small-components-design.md`.

## Files

| File         | What                                                                                                  |
| ------------ | ----------------------------------------------------------------------------------------------------- |
| `types.ts`   | options, controller                                                                                   |
| `attach.ts`  | the dial: value, steps, keys, wave. Start here                                                        |
| `finger.ts`  | turn, tap, release: `atan2` of a press → value                                                        |
| `flight.ts`  | `dialFlight`: the way of a flick to its step, sampled up front                                        |
| `marks.ts`   | which marks are lit, and the wave through them                                                        |
| `readout.ts` | number, knob and slider after a step                                                                  |
| `digits.ts`  | a changed digit slides (9 px, 150 ms); less when steps come faster than that, or the digit stays pale |
| `scale.ts`   | pure: angles, marks, places of the number                                                             |

## Markup

```
[data-radial-dial]             gets data-active, data-held
  [data-dial-wheel]            what the finger turns, a square; what can be grabbed needs touch-action: none
    [data-dial-mark data-at]…  the scale; gets --near and --lit, 0 to 1
    [data-dial-knob]           turned by transform
    [data-dial-readout]        optional: grows once with the wave
    [data-dial-number]         optional: [data-dial-place]… and [data-dial-small]; gets --empty
    [data-dial-middle]…        optional: here the finger is the page's, it only stops a dial that still turns
  input[type=range][data-dial-input]   an own range input of the app is not ours
```

- Number, knob, input may be missing or come later (`refresh()`, a number also at the next step).

## Invariants

- 300° sweep, clockwise = more, also RTL.
- Turn = change of `atan2` × min(1, r / (0.44 · R))², per coalesced event: near the middle a small move stays small. Past an end `resist`, 25° at most.
- Release: `dialFlight` = friction `exp(-2.6 t)` down to 45° / s, then a spring to the nearest step, sampled up front → `springValue.to({ samples })`. Knob = keyframes; marks and digits follow per frame.
- `[data-dial-middle]`: a press there belongs to the page (scroll) or to what lies in it, it only stops a glide. `touch-action` of a parent holds for its children: then the wheel itself must stay `auto`.
- Tap outside 0.62 R glides there (140 / 24), inside only stops. Rests on a step, always.
- `onHold(isHeld)`: a finger took it / let go (ui `useRadialDial().isHeld`).
- `onChange` per step that passes; `show()` never reports, ignored while something turns the dial.
- A mouse press focuses the input with `focusVisible: false`: no ring under the pointer, keys work after it.

## Tests

- `../tests/radial-dial.browser.test.tsx`; ui `libs/ui/tests/radial-dial.server.test.tsx`; cold first turn: ui-docs examples `radial-dial-*`.
