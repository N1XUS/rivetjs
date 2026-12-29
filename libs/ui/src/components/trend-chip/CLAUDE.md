# libs/ui/src/components/trend-chip

> **Keep this file current:** ALWAYS update this CLAUDE.md in the same change whenever code in this directory changes (APIs, layout, commands, invariants, gotchas).

`@rivetjs/ui/trend-chip`: an arrow, a color and a value for a change. Rivet's own component. Motion: `docs/design/specs/2026-12-24-numbers-design.md`.

## Markup

| Part           | Element                                                                                                        |
| -------------- | -------------------------------------------------------------------------------------------------------------- |
| root           | `span[data-slot=trend-chip][data-trend]`, `data-animated="false"` without motion > icon, `span` with the value |
| Prefix, Suffix | `span[data-slot=trend-chip-prefix]`, `span[data-slot=trend-chip-suffix]`                                       |
| Value          | `span[data-slot=trend-chip-value]`                                                                             |
| Indicator      | `span[aria-hidden][data-slot=trend-chip-indicator]`                                                            |

## Invariants

- `trend` is the way of the change, the color says whether it is good: up = good unless `isInverted`.
- Up and down are one icon that CSS turns over, so that the arrow swings.
- The root does not look at its children: CSS (`:has()`) hides our icon while an Indicator is there.
- Digits roll when the value is plain text (`utils/rolled-text.ts`). Next to other parts the number has to be `Value`.
- No state and no script while nothing changes.
- In a `Kpi` the chip waits for the number: `AFTER_NUMBER` here and the delay in `kpi.css` are the same.

## Tests

- `libs/ui/tests/{data-display-pro,section-c}.server.test.tsx`, `live-props.test.tsx`; pages: ui-docs `trend-chip-*`, `kpi-*`.
