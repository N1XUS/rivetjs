# libs/ui/src/components/climate-dial

> **Keep this file current:** ALWAYS update this CLAUDE.md in the same change whenever code in this directory changes (APIs, layout, commands, invariants, gotchas).

`@rivetjs/ui/climate-dial`: a thermostat. Dial = parts of `../radial-dial`, buttons = `NumberStepper`, light behind them = `Veil`, plan = `@rivetjs/cdk/day-plan`. Spec `docs/design/specs/2026-12-24-home-components-design.md`.

## Files

| File                                                          | What                                                |
| ------------------------------------------------------------- | --------------------------------------------------- |
| `root.tsx`, `root-props.ts`                                   | `ClimateDial`: puts everything together. Start here |
| `temperature.ts`                                              | what is set, asked, felt; what a turn does with it  |
| `clock.ts`                                                    | the time in the room, and the plan at that time     |
| `rest.ts`                                                     | face at rest or face to touch                       |
| `ring-hand.ts`                                                | wakes the dial with the first touch                 |
| `light-state.ts`                                              | what the light behind the dial shows                |
| `day-marks.ts`                                                | the 48 half hours of the ring at rest               |
| `words.ts`, `labels.ts`                                       | temperature and sentences; our English words        |
| `context.ts`                                                  | what the root shares, `useClimateDial`              |
| `light.tsx`, `dial.tsx`, `day.tsx`, `stepper.tsx`, `text.tsx` | the parts                                           |
| `spoken.tsx`                                                  | what a screen reader hears by itself                |

## Markup

```
ClimateDial      div[role=group]       data-face, data-mode, data-resting, data-disabled
  Light          Veil behind everything
  Dial           div > RadialDial
    dot          what the room has
    Day          the ring at rest: 48 marks, two times; data-now, data-past
    Text         div > Status, Hint, or a button to ask again
  Stepper        NumberStepper: minus and plus
  Spoken         only when the app draws the parts itself
```

## Invariants

- No gesture of its own: turn, flick and keys are `@rivetjs/cdk/radial-dial`.
- Handle = what is asked, dot = what the room has, colored marks between them = the way still to go.
- Both faces have their marks at the same angles, so only their length changes. The first touch only brings the dial back.
- Never talks to a boiler: `value` = set, `asked` = asked and not set yet, `isUnanswered` = nothing came back.
- Imports `../radial-dial/root.tsx` and `../radial-dial/value.tsx`: moving these files touches this folder.

## Tests

- `libs/cdk/tests/climate-dial.browser.test.tsx`, `libs/ui/tests/home-set*.test.tsx`; ui-docs examples `climate-dial-*`.
