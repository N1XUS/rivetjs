# libs/ui/src/components/range-calendar

> **Keep this file current:** ALWAYS update this CLAUDE.md in the same change whenever code in this directory changes (APIs, layout, commands, invariants, gotchas).

`@rivetjs/ui/range-calendar`: `../calendar` for a range of days, on the cdk `RangeCalendar`. Its `CLAUDE.md` holds here too. Ported from HeroUI v3.2.6 (Apache-2.0).

## Files

| File                       | What                                                                                                |
| -------------------------- | --------------------------------------------------------------------------------------------------- |
| `root.tsx`                 | root: props, contexts, cdk range calendar                                                           |
| `header.tsx`               | header, heading, previous and next                                                                  |
| `grid.tsx`                 | grid, names of the weekdays, body                                                                   |
| `cell.tsx`                 | day with the band and its round button, dot under a day                                             |
| `context.ts`               | the classes of all parts, made once; grid, header, buttons and dot come from `../calendar/shared-*` |
| `range-calendar-motion.ts` | which module moves months and band                                                                  |
| `index.ts`                 | exports only                                                                                        |

- From `../calendar`: `day-view.tsx`, `shared-root.ts`, `month-mover.ts`. From `../calendar-year-picker`: list of years, `contentOf`. From `../calendar-view`: months and years, without the handle of a week.
- The other parts repeat those of `Calendar` on purpose: own `data-slot`, own classes, and a page with one calendar loads nothing of the other.

## Markup

- `[data-slot=range-calendar]` (`data-calendar-motion=range`) > the parts of `Calendar` with `range-calendar-` in front.
- `[data-slot=range-calendar-cell]` carries the band, `span[data-slot=range-calendar-cell-button]` in it the round button: `data-disabled`, `data-hovered`, `data-pressed`, `data-selected` (first and last day only).

## Invariants

- Children of a day go into the button. A function child gets the render props of the cdk day; `undefined` = the number of the day.
- `defaultValue` / `value`: `{ start, end }` go to the cdk as strings.

## Tests

- `libs/ui/tests/range-calendar{,.server}.test.tsx`, `calendar-parts.test.tsx` (both calendars); Chromium `libs/ui/tests-components/calendar.test.ts`; pages: ui-docs `range-calendar-*`.
