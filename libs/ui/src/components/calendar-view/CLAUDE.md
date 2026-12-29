# libs/ui/src/components/calendar-view

> **Keep this file current:** ALWAYS update this CLAUDE.md in the same change whenever code in this directory changes (APIs, layout, commands, invariants, gotchas).

Months and years as tiles over the days of `Calendar` and `RangeCalendar`, the title that leads to them, and the handle of a week that opens to its month. What the views show and do: `@rivetjs/cdk/calendar/views`. Spec: `docs/design/specs/2026-12-24-calendars-design.md`.

## Files

| File                 | What                                                                                 |
| -------------------- | ------------------------------------------------------------------------------------ |
| `view-trigger.tsx`   | title: days to months, months to years                                               |
| `tile-grid.tsx`      | months of a year, twenty years                                                       |
| `tile-cell.tsx`      | one month, one year                                                                  |
| `expand-trigger.tsx` | handle under a week                                                                  |
| `view-state.ts`      | `useCalendarView` for parts of an app                                                |
| `use-views.ts`       | what the roots keep: view, week or month                                             |
| `view-motion.ts`     | one motion per calendar for all its layers; holds the picture while the module comes |
| `held-picture.ts`    | keeps the view that was seen, and gives the page back                                |
| `opening-motion.ts`  | week and month under the handle; keeps a finger for the module                       |
| `motion-modules.ts`  | the two cdk modules, and the wait for them on a page that was pressed early          |
| `slots.ts`           | classes per part                                                                     |
| `index.ts`           | exports only                                                                         |

## Markup

- `button[data-slot=calendar-view-trigger]` > `calendar-view-title`, `calendar-view-indicator`.
- `[data-slot=calendar-month-grid|calendar-year-grid][role=group]` (`data-calendar-layer=months|years`, `data-open`, `inert` while closed) > `[data-slot=calendar-tiles]` > `button[data-calendar-tile]` (`data-slot=calendar-month-cell|calendar-year-cell`, `aria-pressed`, `aria-current=date`).
- `button[data-slot=calendar-expand-trigger][data-calendar-handle]` > `calendar-expand-handle`.

## Invariants

- Layers are always in the page, anchored to the days. Safari before 26 has no anchors: `seatOverDays` writes `top` / `height`.
- Tiles are made when their view is first shown and kept while it goes out.
- The first change waits up to 250 ms for its module (`PATIENCE`), then the new view is simply there. The view that comes is transparent, not hidden: the focus goes into it at once.
- Layers of a calendar are counted; the last one that goes takes the motion with it. The list of years counts too.
- One top-level await for both modules (`motion-modules.ts`): two would wait one after the other.
- A press on the title of a closed week opens the month first.
- `ExpandTrigger` needs a `Calendar` with `defaultExpanded`, `isExpanded` or `onExpandedChange`, else it throws.

## Tests

- `libs/ui/tests/calendar-view.test.tsx` (modules that come late); Chromium `libs/ui/tests-components/calendar.test.ts`; pages: ui-docs `calendar-months-and-years`, `calendar-month-tiles`, `calendar-week-with-events`.
