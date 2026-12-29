# libs/cdk/payment-card

> **Keep this file current:** ALWAYS update this CLAUDE.md in the same change whenever code in this directory changes (APIs, layout, commands, invariants, gotchas).

`@rivetjs/cdk/payment-card`: `attachPaymentCard(root, { onAim, onTurn, onRest, isSilent })` → `{ isBack, angle, press, turn, freeze, destroy }`; `settleDigits(element, text, isInstant?)`. Base = `../gestures`. ui = `@rivetjs/ui/payment-card` (details, copying, freezing with a promise). Spec `docs/design/specs/2026-12-24-finance-components-design.md`.

## Files

| File         | What                                                                           |
| ------------ | ------------------------------------------------------------------------------ |
| `attach.ts`  | finger, press, freezing; finds the parts anew before each of them. Start here  |
| `turning.ts` | the turn: under a finger, thrown, to a face; what the app hears about it       |
| `tilt.ts`    | the lean under a finger that goes up or down; read by the turn, writes nothing |
| `ice.ts`     | the canvases on the page: frost grows, melts, is removed                       |
| `frost.ts`   | the crystals as strokes with a time of birth, pure; draws a range of them      |
| `digits.ts`  | `settleDigits`: digits that run and settle from left to right                  |
| `parts.ts`   | finds stage, body and faces by attribute                                       |
| `types.ts`   | options and controller                                                         |

## Markup

```
[data-card-stage]              perspective; the finger works here
  [data-card-body]             preserve-3d; the only thing that turns
    [data-card-face="front"]   [data-card-frost] in each face, empty: the canvas comes when the card freezes
    [data-card-face="back"]    turned by rotateY(180deg) in CSS
```

The root gets `data-dragging` while a finger holds the card.

## Invariants

- One spring (`angle` in `turning.ts`, degrees) moves everything; the tilt is samples read inside its pose, never a second writer of `transform`. Both flights end together (samples are padded).
- Faces change by `visibility` at 90 degrees: Safari shows parts of a face that looks away. CSS needs `backface-visibility: hidden` too.
- `onAim` = where it goes (ask for details), `onTurn` = what is seen, `onRest` = it lies still (take details away). Aim changes under the finger at 90 degrees.
- `press(click)` turns; clicks on a control of an app on a face (`controlIn`: buttons, links, fields, labels, roles) do not. No `onTap`: on a resumed page the `pointerup` may never come, the click always does.
- At rest the angle is below 360.
- Canvas exists only while frozen. Its colour is the CSS `color` of `[data-card-frost]`, read when it freezes, for all faces before the first canvas is added. Same seed = same frost: the order of the `random()` calls in `frost.ts` is part of the look.
- No layout read anywhere.
- Any part may be missing or come later: `refresh()` at each press, turn and freeze; another stage gets its own drag.

## Tests

- `../tests/payment-card.browser.test.tsx`; ui `libs/ui/tests/payment-card.server.test.tsx`; production pages: ui-docs examples `payment-card-*`.
