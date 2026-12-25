# @rivetjs/cdk/range-calendar
> **Keep this file current:** ALWAYS update this CLAUDE.md in the same change whenever code in this directory changes (APIs, layout, commands, invariants, gotchas).

RAC `RangeCalendar`: re-export of the calendar parts (one implementation in `../calendar/`).

## Entry points
- `@rivetjs/cdk/range-calendar` -> `index.tsx`: `RangeCalendar` + the calendar parts, contexts
- `@rivetjs/cdk/range-calendar/behaviour` -> `behaviour.tsx` (explicit export): re-exports `rangeCalendarProps`, grid / cell props + handlers, `rangeCalendarFocusOut` from `../calendar/behaviour.tsx`
- `@rivetjs/cdk/range-calendar/motion` -> `motion.ts` (Rivet, 2026-12-25): `attachRangeCalendarMotion` for the `motion` prop = `attachCalendarMotion` with `range-band.ts` as its third argument (`CalendarBand`: `note` before the days change, `change` after, `end`)

## Rules / Gotchas
- `range-band.ts`: what moves is empty copies of days (band: two windows per week under the days; mark: a copy of the end's look + a window over copies of the numbers). Band, mark and corners are found by `study()` from copies in the looks middle / alone / first / unselected: no class, size or colour of ours in the script.
- A day keeps what it also shows unselected (`gives`: border, shadow; a ground goes below the band, `groundOf`). A mark's own look sits in an isolated box: days may have a `z-index`, the numbers would end up under it.
- A range that begins on the last day of a week (ends on the first one) may show no band there: that copy carries the attributes of the end (`nameEnds`). A bordered day keeps its final corners meanwhile (`edges`).
- Copies take the inline style the day had before we lent it ours (`own`), otherwise marks are invisible in one-box styles.
- `data-selection-pair` on both ends of two neighbouring days in one week of one month (`calendarCellProps`, `mode: "range"` only). `study()` asks what the track of such a day is filled with; if that differs from the middle, a second ground lies over the band and its opacity follows the distance of the ends (`unity`, `MELT`).
- A page change moves no band: the month comes with its range. No finger on the months while a range is dragged (`canDrag`).
- Tests `tests/range-calendar-motion.browser.test.tsx`: a new style = a new row in its table, first and last moment against rest.
- Root `data-commit-behavior` (`commitBehavior` select / clear / reset); range prompts rendered hidden; see ../calendar/CLAUDE.md

## See also
- [../calendar/CLAUDE.md](../calendar/CLAUDE.md), `apps/cdk-docs/content/components/range-calendar.md`

- Band and pair (2026-12-25): a first day alone gets no band (it would show around the growing mark); the common ground of a pair fades out over half a day when the band leaves its week and is not there below one day of width (`Week.leaves`, `unity`).
- Pressed end: once the pointer has been over another day it is a drag, also when it comes back (`calendarGridPointerOver` clears `anchorPressed` / `boundaryPressed` = usePress `onPressEnd`). Before, pulling an end away and back began a new range.
