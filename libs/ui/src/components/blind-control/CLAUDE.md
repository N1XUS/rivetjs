# libs/ui/src/components/blind-control

> **Keep this file current:** ALWAYS update this CLAUDE.md in the same change whenever code in this directory changes (APIs, layout, commands, invariants, gotchas).

`@rivetjs/ui/blind-control`: a window with a blind in it. Pull the rail, tilt the slats. Gestures = `@rivetjs/cdk/blind-control`. Spec `docs/design/specs/2026-12-24-home-components-design.md`.

## Files

| File                        | What                                                                              |
| --------------------------- | --------------------------------------------------------------------------------- |
| `root.tsx`, `root-props.ts` | `BlindControl`: puts everything together. Start here                              |
| `values.ts`                 | level and tilt: held by the app or by us; what was asked                          |
| `window.ts`                 | the drawn window: time of a motor, the hand on it, cdk gestures                   |
| `words.ts`, `labels.ts`     | "40% open", "Going up"; our English words                                         |
| `keys.ts`                   | keys of the level                                                                 |
| `context.ts`, `slots.ts`    | what the root shares, `useBlindControl`; classes                                  |
| `scene.tsx`, `view.tsx`     | Scene (window, slats, light on the floor); View                                   |
| `status.tsx`                | Status, RetryButton                                                               |
| `stops.tsx`                 | Stops, Stop                                                                       |

## Markup

```
div[role=group]                 data-face, data-disabled
  Scene                         --blind-control-open, --blind-control-tilt, --blind-control-time
    floor                       light: gap, one for each slat
    div[data-blind-window]      --blind-control-asked, data-held (cdk)
      View                      or what the app wrote
      slats, cords, rail
      div[data-blind-rail]      line and grip
      input[type=range]         level: keys, screen reader
      input[type=range]         slats
  Status > RetryButton
  Stops > Stop
```

## Invariants

- Everything that is seen, slats and the light on the floor, is calculated by the stylesheet from the two numbers: the server draws the window as it is, a theme or another width needs no script.
- It never talks to a motor. `value` = what is true, `asked` = where the rail was pulled to: a pale line. The blind goes to `value` at the speed of a motor, also when the motor only says where it has arrived.
- Without a device the hand moves the blind itself. One that was on its way needs 160 ms to be at the hand.
- `TRAVEL` 174 px = height of the window less a pile of slats, same number in the stylesheet.
- The spoken line stands in `Status`, and in the root when the app has a layout of its own.

## Tests

- `libs/ui/tests/home-set*.test.tsx`; cdk `libs/cdk/tests/blind-control.browser.test.tsx`; ui-docs examples `blind-control-*`.
