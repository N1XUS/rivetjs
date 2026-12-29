# libs/cdk/money-pots

> **Keep this file current:** ALWAYS update this CLAUDE.md in the same change whenever code in this directory changes (APIs, layout, commands, invariants, gotchas).

`@rivetjs/cdk/money-pots`: `attachMoneyPots(root, options)` → `{ amounts, held, press, key, choose, move, refresh, destroy }`; pure `potLevel`, `GOAL_LEVEL`. ui = `@rivetjs/ui/money-pots`. Spec `docs/design/specs/2026-12-24-finance-components-design.md`.

## Files

| File        | What                                                                                 |
| ----------- | ------------------------------------------------------------------------------------ |
| `attach.ts` | puts the files together, the controller. Start here                                  |
| `hand.ts`   | takes a drop out, holds it, lets it fall; press, `move`                              |
| `answer.ts` | hands a move to the app, waits, gives the money back                                 |
| `finger.ts` | a finger or a mouse that pulls a drop                                                |
| `fall.ts`   | the way of a falling drop as keyframes, pure                                         |
| `drop.ts`   | the drop on the page: place, size, color                                             |
| `shelf.ts`  | all pots: amounts, places, what they show, the one drawing for all                   |
| `reader.ts` | pots and elements that come, change and go                                           |
| `water.ts`  | the water of one pot on a canvas, or without one (`createStill`)                     |
| `waves.ts`  | 28 tied points, no page                                                              |
| `spray.ts`  | droplets                                                                             |
| `level.ts`  | level of an amount, shared with the server                                           |
| `scene.ts`  | types that the files share: `Pot`, `Box`, `Held`, `Scene` (`held`, `fall`, `isGone`) |
| `types.ts`  | options, events, state, controller                                                   |

## Markup

```
[data-money-pots]                  position: relative; gets data-held (id of the pot), data-falling
  [data-pot="id"]                  a button; gets aria-pressed (a drop was taken from it), aria-label, data-over, data-done, data-waiting
    [data-pot-tank]                its text color is the color of the water; gets data-moving
      [data-pot-water]             the water at rest; its height is the level
      [data-pot-canvas]            on show while the tank has data-moving
    [data-pot-amount]              text
  [data-pots-drop]                 position: absolute; left: 0; top: 0; no size, on show while the root has data-held
    [data-pots-drop-body]          the drop itself, around that point; gets --money-pots-drop-color
      [data-pots-drop-amount]      text
```

## Invariants

- A held drop is in no pot; the sum of pots + drops in the air never changes.
- Canvas only while something moves (`data-moving` on the tank); at rest `[data-pot-water]` is drawn by CSS and must look the same: top 2 px above the level at 40 %, full color 4 px lower.
- One loop per root (`../effects/loop.ts` `startDrawing`): sleeps at rest, off screen, in a hidden tab.
- An amount in `pots` is shown only when it differs from the last one the app gave: what a drop did stays until then.
- Parts are found anew in `refresh()` (`reader.ts`) and with every lift (`drop.find`); each may be missing (`createStill` = water without a canvas; no drop = money moves at once). A pot keeps its amount, waiting and drop when its element is replaced.
- A pot that leaves `pots` while it is held: the drop ends at once, `held` is free.
- `move()` = lift + `LOOK` ms + the same fall; tells `move`, never `lift`. Its promise ends in `letFall` / the answer of `onMove` / `destroy`.
- `onState` after every write of an amount, of `held`, of `waiting`; never while the reader runs (`shelf.isReading`: no signal is written while a list is drawn).
- `:disabled` on a pot counts like `isDisabled` for that pot: no lift, no target.
- Let go: over the water it falls from that place, under it it floats up (200 ms), elsewhere it is carried over the glass (190 to 380 ms by distance, soft start), then falls. 26 px above a finger, on the pointer of a mouse.
- Sideways or 200 ms rest lifts, up / down is the page's (`touch-action: pan-y`).
- Places of the glasses are measured when a drop is taken. While it moves nothing is measured and nothing is looked up: the marked pot is known (`shelf.marked`).
- An answer that comes after the app took one of the two pots away moves nothing back, only `fail` is told. `destroy` during a drag takes `data-held` off.

## Tests

- `../tests/money-pots.browser.test.tsx`; ui `libs/ui/tests/finance-set.server.test.tsx`; production pages: ui-docs examples `money-pots-*`, `showcase-finance`.
