# @rivetjs/cdk/calendar
> **Keep this file current:** ALWAYS update this CLAUDE.md in the same change whenever code in this directory changes (APIs, layout, commands, invariants, gotchas).

RAC `Calendar` + `RangeCalendar` parts port (react-aria-components Calendar.tsx), react-aria calendar hooks, react-stately calendar state.

## Entry points
- `@rivetjs/cdk/calendar` -> `index.tsx`: `Calendar`, `RangeCalendar`, `CalendarGrid`, `CalendarGridHeader`, `CalendarHeaderCell`, `CalendarGridBody`, `CalendarCell`, `CalendarHeading`, `CalendarMonthPicker`, `CalendarYearPicker`; contexts `CalendarContext` (rv-calendar), `RangeCalendarContext` (rv-range-calendar), `CalendarStateContext` (rv-calendar-state), `RangeCalendarStateContext` (rv-range-calendar-state); render-props types
- `@rivetjs/cdk/calendar/behaviour` -> `behaviour.tsx` (explicit export): `calendarProps` / `rangeCalendarProps(props, state)` ({ calendarProps, prevButtonProps, nextButtonProps, errorMessageProps, title }), `calendarGridProps({ startDate?, endDate?, weekdayStyle }, state)`, `calendarCellProps({ date, isOutsideMonth, isDisabled }, state)`, `calendarHeadingProps`, `calendarMonthPickerProps` / `calendarYearPickerProps` ({ aria-label, value(), onChange, items() }) (year picker: one year list per input set — focused date, locale, time zone, min / max — shared by `value` / `items` / `onChange`, `yearItemsMemo`); handlers `(event, state)`: `calendarGridKeyDown`, `calendarGridFocusIn/Out`, `calendarGridMouseDown`, `calendarGridPointerDown/Up/Over/Out`, `calendarGridClick`, `calendarGridContextMenu`, `rangeCalendarFocusOut`, `calendarPreviousPress` / `calendarNextPress`; helpers `focusCell`, `cellState`, `gridWeeks`, `gridStartDate`, `weekDays`, `cellKey`, `GRID_KEYS`
- `@rivetjs/cdk/calendar/motion` -> `motion.ts` (Rivet, 2026-12-24): `attachCalendarMotion(state, { isDisabled, isSwipeable, titles })` for the `motion` prop; spec `docs/design/specs/2026-12-24-calendars-design.md`
- `@rivetjs/cdk/state/calendar` -> `../state/calendar.ts`: `createCalendarState`, `createRangeCalendarState`, React Stately methods as `fn(state, …)`; state signals `hoveredCell` / `pressedCell` / `focusVisibleCell`; `state.aria` = hookData (plain data)

- `@rivetjs/cdk/calendar/views` -> `views.ts` (Rivet, 2026-12-25): days / months / years: `calendarViews(view, setView)` for the `views` prop, `calendarTiles`, `showView`, `chooseTile`, `tilesKeyDown`, `viewTitle`, `viewLabel`, `viewChanged` (effect of a layer), `useViewPages` (arrows turn years while they are shown)
- `@rivetjs/cdk/calendar/view-motion` -> `view-motion.ts`: `attachCalendarViewMotion(state, { isDisabled })` = camera over days, months, years, or days and a list of years; layers `[data-calendar-layer=months|years|list]`
- `@rivetjs/cdk/calendar/opening` -> `opening.ts`: `attachCalendarOpening` = a week that opens to its month, under a finger or a press; needs `visibleDuration` as an accessor

## Layout
- `index.tsx` parts; `calendarRoot` shared by Calendar / RangeCalendar: provides ButtonContext slots `previous` / `next`, HeadingContext (title), state context, Calendar(Range)Context `{ firstDayOfWeek }`, TextContext slot `errorMessage`
- Preset (no children): `<header><Button slot="previous"/><Heading/><Button slot="next"/></header>` + one `CalendarGrid` per visible month; passed lazily (`defaultChildren: () => …`) so it renders inside the Provider
- `behaviour.tsx` (.tsx: closures resume) · `intl.ts` generated · `../range-calendar/` re-exports
- tests: `tests-components/calendar-state.test.ts`, `calendar-keyboard.test.ts`, `calendar-parts.test.ts` (Rivet-name adapters at file top), `dates-calendar.test.ts` (`/calendar`), `dom-events-dates.test.ts`

- `motion.ts` (strip, finger), `motion-box.ts` (sizes and places in fractions, own px), `motion-mark.ts` (day mark), `motion-title.ts`, `motion-types.ts` (types only: what `index.tsx` and `state/calendar.ts` import); tests `tests/calendar-motion.browser.test.tsx`
- `CalendarMotion.still(is)`: `opening.ts` moves the weeks itself; marks and band land first and a day chosen meanwhile changes where it stands (they are measured against the body, the weeks move). `motion-title.ts`: year and what stands beside the title share one slide; tests `tests/calendar-title.browser.test.tsx`.

## Motion
- Seam: `state.motion` (browser only, set by `startMotion`), `movingRows(state, key, make, ref, offset)` for every grid body (also the ui day view): asks `motion` right before the rows change, takes rows that are ready (a page a finger pulled in), else renders. Without `motion` it is `make` alone.
- `begin` (first grid asked, old rows still in) → rows replaced by the runtime → `place` (microtask: old rows become an `inert` picture, strip set off). A second change in the same tick places the first one before it starts.
- `focusCell` runs before `place` and must not scroll while `motion.isMoving`. Dates and ids leave the old rows in `place`, not in `begin`: focusout of the removed cell still reads its date.
- `MovingGrid.build` renders a neighbour under the owner of the grid body with `viewFrom(state, start)`: own `start`, all other signals shared, so its rows stay right when they become the real ones.
- Strip = one `springValue` in px; `pose` answers for months, pictures, weekdays, the cut (table: `overflow-y: clip`) and what lies below. `lend` / `giveBack` keep the inline styles of others.
- Months are cut where the grids end, not where the calendar ends: one grid `overflow-x: clip` on itself, a row of grids a static `clip-path` on each that reaches over the row (a month crosses from grid to grid).
- Any style has to work: read from the elements, never write a size or a look of ours. New rule of motion = new row in the test's `MATRIX`.
- `measure` = the one read pass; `stand` and the old month write before it, `lay` after it. A read anywhere else in `place` = one more layout. Counted in `libs/ui/tests-components/calendar.test.ts` ("stays cheap").
- `roomFor` (height of the grid with a month of another height) and `lookAround` (what moves on the page with it): a layout or two, once; kept in `rooms` / `around` until `sign` or the calendar's place changes.
- Nothing that holds a grid may be animated: a part that cuts (the table) inside another moving part puts every frame on Chrome's main thread (15 -> 36 style passes). `lookAround` hands the shift to the children.
- `data-selected` is taken off the day the mark goes to (`data-mark-away`): own code reads the chosen days from `aria-selected`.
- One layout for the old and the new month (`place`): the old rows go in before anything is read. No read in `begin`: the framework has just written there.
- `weekDays` reads the first date only in a day view: weekday cells stay when the month changes.
- Grid and body have to be boxes: a `<table>` layout is neither cut nor moved in Safari.
- `calendarGridPointerDown` asks `motion.press` first: `false` = the touch was for the moving strip. A swipe calls `dropCalendarPress`.

- `motion-around.ts`: what a height does to the page (`lookAround`: movers, boxes that cut, painted boxes), lent inline styles (`lender`). `UNANCHORED`: an element with an `anchor-name` costs Chrome a layout per frame while it is transformed, whether anything is anchored to it or not (12 -> 25); the name is lent away meanwhile, and an anchored layer keeps the place it had in px. Texts for screen readers only (1 x 1 px) are no movers.
- Turned on its way: start = `get()` of the spring, which is the place of the next picture (`gestures/CLAUDE.md`); add nothing.
- Quick flick = one month in the direction of this finger, whatever is left of the last one.

## Views
- `view-motion.ts`: one spring over the levels; each layer is scaled around the tile the nearer one goes into. `change()` waits a microtask: tiles and weeks are in the page by then; several in one task are one. `data-moving` = in the picture although closed.
- List of years: its years move, not the list (it keeps its scroll place, `overflow: hidden` meanwhile). A year scrolled away: the way ends at the edge it is behind.
- The ui holds the old picture until the module is there, 250 ms at most (`libs/ui/src/components/calendar-view/view-motion.ts` `awaitedMotion`): a quick tap is over before the code has come. What comes is transparent meanwhile, never `visibility: hidden`: the focus goes into it right away, and the browser puts none on hidden things.
- Scripted focus goes through `moveFocus` (`gestures/focus.ts`): no ring after a tap in Safari.
- `visibleDuration` as an accessor: `state.isDurationLive`; without one nothing changes for a calendar.
- Tests `tests/calendar-views.browser.test.tsx`.

## Title
- `calendarHeadingProps({ format: "months" })` (Rivet, default in ui): several weeks or days = `rangeInMonths`: "Sep – Oct 2026". Words between month and year ("de", "р.") left out, order of the locale kept, the same year once. `title` and `aria-label` of the calendar keep the full dates. Test `tests/calendar-title.test.ts`, 14 languages.

## Rules / invariants
- Quick touch releases before the 200 ms drag timer start a pending range exactly once; they must not fall through into the end-date selection branch. The second tap completes it (including a one-day range); held-touch dragging still completes on release. This grid-owned path also serves DateRangePicker popovers; `tests/calendar-touch.browser.test.tsx` covers both (CX-DRPTOUCH 2026-10-28).
- Grid handlers delegated on `<table role="grid">` (`data-rk={GRID_KEYS}`); user handlers destructured into locals, chained after own
- Body rows = one binding over the computed `startDate` key (`gridRows`): outside `focusedValue` writes move the grid
- Resume: structural bindings (body rows, weekday header, page buttons) must not read `focused` / `anchor` — a resumed region wakes on the first change of any leaf signal read on the server (runtime: region entries record the leaf signals behind a computed) and re-creates the focused cell. `visibleStart` reads only `start` unless `focusControlled` (`focusedValue` signal); every internal focus write keeps `start` corrected (`syncStart` → `correctedStart`). `availableRange` reads `anchor` only with `isDateUnavailable` and contiguous ranges; per-cell predicates (`isCellDisabled`, `isInvalidDate`, `focusedDate`, `correctedStart`) take min / max / range from one walk (`state/calendar.ts` `bounds`, plain function — no memo, so bindings track the same signals): 42-cell range pass with an anchor 1024 → 455 µs, `isDateUnavailable` calls 9627 → 4219 (FIX-CDK 2026-11-01)
- CalendarCell spreads `tabindex` (lowercase key): a `tabIndex` key makes the resumed spread binding drop + re-set the attribute on activation, blurring the focused cell (runtime spread diff: rendered `tabindex` vs key `tabIndex`)
- focusout to nowhere from a cell that is no longer the focused date (paged out → disabled → Chrome blurs it before the body re-renders) is an internal move (`movedAway`): neither `isFocused` nor the range commit change
- Cell hover / press / focus-visible = state signals (render props reactive); root `data-rv-calendar={state.id}` (focusCell re-finds a re-created root)
- Accessor context values (`defaultValue`, `defaultFocusedValue`, `isInvalid`) from a picker are resolved once (`resolveAccessors`); `autoFocus` = clientEffect focusing the focused cell
- No `locale` / `timeZone` props: I18nProvider

## Gotchas
- `dates-calendar` "server ARIA … cold arrow key": no calendar code loads before interaction (visible preload only for one symbol on ≥3 rows of one `For` list), but after the cold ArrowDown the new cell keeps `tabindex="-1"` (known failure, 2026-10-06); range "focus leaving mid-selection" still flaky on the first load after a fresh build (a PageDown typed right after ArrowRight is sometimes lost)
- Controlled `focusedValue` (signal): the grid still reads `focused`, so its rows re-create on the first focus move of a resumed page (until the runtime tracks computeds in region entries); `focusCell` re-focuses the new cell
- Callbacks (`isDateUnavailable`, `onChange`, `createCalendar`) must be inline arrows / local consts

## See also
- [../CLAUDE.md](../CLAUDE.md), [../range-calendar/CLAUDE.md](../range-calendar/CLAUDE.md), [../date-picker/CLAUDE.md](../date-picker/CLAUDE.md), `apps/cdk-docs/content/components/calendar.md`
- `render` (RAC DOMRenderProps): `if (render) return render(attrs, renderProps)` before the compiled element (default path unchanged); reactive attrs are accessors, handlers inline arrows; parts: Calendar, RangeCalendar, CalendarGrid (render path keeps the grid Provider outside), CalendarGridHeader, CalendarHeaderCell, CalendarGridBody, CalendarCell (the `<td>` stays, `render` replaces the inner div); tests `tests/render-date-color.browser.test.tsx`
- `CalendarHeading` `render` (RAC: Heading render prop) forwards to cdk `Heading`: a custom element keeps the month text and follows paging (`tests/render-date-color.browser.test.tsx`). Preset parts (`defaultChildren`) have no RAC counterpart / `render`.
- Resume: props hold date values as captured by the root's closures: pass strings (or Signals of strings); a `CalendarDate` instance in `defaultValue` / `minValue` / … fails the server render ("Cannot resume …: CalendarDate instance is not serializable"; dev names the capture). `@rivetjs/ui` converts (`libs/ui/src/utils/date-value.ts`).
- Live flags (LIVE-REST 2026-10-09): Calendar / RangeCalendar `isDisabled` / `isReadOnly` / `isInvalid` live (`untrack` body + `liveOptions(CALENDAR_LIVE)`; `resolveAccessors` keeps a live `isInvalid`); state keeps creation `isDisabled` / `isReadOnly` / `invalidProp` + accessors `disabled` / `readOnly` / `invalid`, read `isCalendarDisabled` / `isCalendarReadOnly` (cells, prev / next, `setValue` / `selectDate`, presses); grid `aria-*` via `calendarFlagAttr`; root `data-disabled` only in the spread bag. CalendarCell's own `isDisabled` prop stays read once

- ID-RESUME (2026-10-27): Generated calendar grid, error and range-selection prompt roots (state/calendar.ts) use the shared `resumedId()` keyed-signal helper. The resume record retains the server id when parts adopt independently. Existing explicit-id fallback and ARIA behaviour are unchanged.
