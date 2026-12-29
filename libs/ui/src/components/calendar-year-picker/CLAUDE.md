# libs/ui/src/components/calendar-year-picker

> **Keep this file current:** ALWAYS update this CLAUDE.md in the same change whenever code in this directory changes (APIs, layout, commands, invariants, gotchas).

The list of years of `Calendar` and `RangeCalendar`, and the title that opens it. Ported from HeroUI v3.2.6 (Apache-2.0). The years come from `calendarYearPickerProps` of the cdk.

## Files

| File                     | What                                                            |
| ------------------------ | --------------------------------------------------------------- |
| `trigger.tsx`            | title as a button, its words, its arrow                         |
| `grid.tsx`               | the list                                                        |
| `cell.tsx`               | all years, one year                                             |
| `years.ts`               | which years there are, their words, going to one                |
| `grid-actions.ts`        | presses and keys in the list                                    |
| `grid-opening.ts`        | what happens when the list opens or closes                      |
| `grid-context.ts`        | what the list shares with its years, values of a function child |
| `year-picker-state.ts`   | open or closed, held by calendar or app                         |
| `year-picker-context.ts` | what a calendar shares with the parts for years and months      |
| `use-calendar-state.ts`  | state of the calendar around                                    |
| `content-of.ts`          | children or function child; also for a day of `RangeCalendar`   |
| `slots.ts`               | classes per part                                                |
| `index.ts`               | exports only                                                    |

## Markup

- `button[data-slot=calendar-year-picker-trigger]` (`aria-expanded`, `data-open`) > `span` `-trigger-heading`, `span` `-trigger-indicator`.
- `[data-slot=calendar-year-picker-grid][role=listbox]` (`data-calendar-layer=list`, `data-open`, `aria-hidden`) > `button[data-slot=calendar-year-picker-year-cell]` (`data-year`, `data-selected`, `aria-selected`).

## Invariants

- The list is always in the page and covers the days: `top` / `height` are read from `[data-slot=<calendarGridSlot>]` when it opens.
- Three years in a row, known to css and to `COLUMNS`.
- One tab stop: the active year. When it is no longer in the list, the first one.
- A key at either end is left to the browser. `onKeyDown` of the app runs first; one it has prevented does nothing here.
- Opening: the year goes to the middle, then the picture moves, one frame later the focus follows. Closed before that frame: no focus.
- Closing: a focus in the list goes back before the list is hidden, to the title, else to the day.
- Choosing a year: `holdDays` first, then close and change the date in one batch.
- `clientEffect` runs at load when the server sent an open list, else at the first input.
- A year draws its `<button>` through `render`: the cdk button forwards neither `aria-selected` nor a changing `tabindex`.
- Values of function children are getters, read where the child draws.

## Tests

- `libs/ui/tests/calendar-year-picker.test.tsx`, year cases in `calendar.test.tsx` and `range-calendar.test.tsx`; Chromium `libs/ui/tests-components/calendar.test.ts`.
