# libs/ui/src/components/calendar

> **Keep this file current:** ALWAYS update this CLAUDE.md in the same change whenever code in this directory changes (APIs, layout, commands, invariants, gotchas).

`@rivetjs/ui/calendar`: a calendar to choose days in. Dates, keys, roles and months come from `@rivetjs/cdk/calendar`; this folder gives look, icons, usual bounds, the day view, and connects months, years and motion. Ported from HeroUI v3.2.6 (Apache-2.0).

## Files

| File                                                            | What                                                                                                |
| --------------------------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| `root.tsx`                                                      | root: props, contexts, cdk calendar                                                                 |
| `header.tsx`                                                    | header, heading, previous and next                                                                  |
| `grid.tsx`                                                      | grid, names of the weekdays, body                                                                   |
| `cell.tsx`                                                      | day, dot under a day                                                                                |
| `day-view.tsx`                                                  | header and body when a number of days is shown; also for `RangeCalendar`                            |
| `shared-root.ts`                                                | props, bounds and motion options of both roots                                                      |
| `context.ts`                                                    | the classes of all parts, made once                                                                 |
| `shared-context.ts`                                             | `SharedCalendarContext`: what the parts of both calendars get from the root (`dayView`, `slots`)    |
| `shared-grid.tsx, shared-header.tsx, shared-cell-indicator.tsx` | make the parts of `Calendar` and `RangeCalendar` for a `data-slot`: `calendarGrid("calendar-grid")` |
| `on-demand.ts`                                                  | a module that waits for the first input in a calendar; also for `calendar-view`                     |
| `month-mover.ts`                                                | `motion` of a cdk calendar until its module is there; also for `RangeCalendar`                      |
| `calendar-motion.ts`                                            | which module moves the months here                                                                  |
| `index.ts`                                                      | exports only                                                                                        |

## Markup

- `[data-slot=calendar]` (`data-calendar-motion` unless `isAnimated={false}`, `data-view=months|years`, `data-year-picker-open`) > parts with `data-slot=calendar-header`, `-heading`, `-nav-button`, `-grid`, `-grid-header`, `-header-cell`, `-grid-body`, `-cell`, `-cell-indicator`.
- `calendar--week-view` / `calendar--day-view` from `visibleDuration`.
- Header and body of the grid are boxes (css), not table rows: the body is what moves.

## Invariants

- `index.ts` puts the parts on the root with `Object.assign`, without a cast: the build follows it to find what `<Calendar>` renders.
- Date props reach the cdk as strings (`dateProps`, `boundsOf`): it keeps its props for a resumed page, and a date instance cannot be kept. Values are read once; a controlled value is a Signal of the string.
- No bounds from the app: 1900-01-01 to 2099-12-31, counted in the calendar of the locale.
- The cdk reads `class` once: a live one goes in as a function (`hasLiveProp`) on root, day and arrows.
- Outside of a `Calendar` a part has only the class of the app (`context.slots` is missing there).
- Day view (`visibleDuration.days`, seven or more, function children) draws its own rows from `visibleRange(state)`. Fewer days: the grid of the cdk.
- `calendar-motion.ts` waits (top-level await) on a page that came with a calendar and was pressed before its code ran: that press moves too. A page nobody touches loads no motion.
- Motion lives in `@rivetjs/cdk/calendar/motion`. While it comes, `month-mover.ts` remembers grids, their rows and `still`, and hands them over.
- A `ref` of the app replaces ours: then the list of years finds no days to cover.

## Tests

- `libs/ui/tests/calendar{,.server}.test.tsx`, `calendar-parts.test.tsx`, `calendar-month-mover.test.ts`; Chromium `libs/ui/tests-components/calendar.test.ts`; pages: ui-docs `calendar-*`.
