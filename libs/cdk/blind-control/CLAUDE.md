# libs/cdk/blind-control

> **Keep this file current:** ALWAYS update this CLAUDE.md in the same change whenever code in this directory changes (APIs, layout, commands, invariants, gotchas).

`@rivetjs/cdk/blind-control` (`index.tsx` → `attach.ts`): `attachBlindControl(window, options)` → `BlindControlController` (`tiltTo` `press` `cancel` `destroy`). Spec `docs/design/specs/2026-12-24-home-components-design.md`. ui: `blind-control`. On `gestures` `attachDrag` + `springValue`; draws nothing itself.

## Markup

```
[data-blind-window]              sideways: the slats tilt; needs `touch-action: pan-y`; data-held while it is pulled (written)
  [data-blind-rail]              up and down: the blind goes; needs `touch-action: none`
```

## Invariants

- Finger: up / down only from `[data-blind-rail]` (`touch-action: none`), else the page scrolls. Mouse: anywhere on the window. Sideways = tilt, never from a control of the app on the window (`controlIn`), 150 px = all of it, mirrored in RTL.
- Pull 1:1 (`travel` px), starts from `level()`, tick at both ends, `onLevelEnd` once.
- Release of a tilt: nearest quarter with speed (`vx / 900`), spring 180 / 19; `onTiltEnd` says the quarter at once.
- `tiltTo(goal)` = no-op when a finger said it (the app writes the value back) or while a finger turns.
- Tests `../tests/blind-control.browser.test.tsx`.
