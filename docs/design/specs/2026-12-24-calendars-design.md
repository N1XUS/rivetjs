# Calendars (2026-12-24)

- Status: slice 1 built (`Calendar`: months, swipe, title, day mark, sizes). Slice 2 built (`RangeCalendar`: band, ends, sizes). Slice 3 built: months and years, week that opens, one layout for two months, two days as one pill, title on one line.
- Code: `libs/cdk/calendar/motion.ts` (strip, finger), `motion-mark.ts`, `motion-title.ts`, `motion-around.ts` (the page around), `views.ts` + `view-motion.ts` (months, years), `opening.ts` (week that opens), `motion-types.ts` (seam). Mock and change table: `.artifacts/ui-components/calendars` (`TABLE.md`).
- Idea: **time is one strip, the calendar a window on it.**

## Months

- One number, px from its place, drives months, the edge under the last week and what lies below. Critically damped, pace 24: looks finished at 260 ms.
- Arrow, key past the edge, finger, "today", `focusedValue` from the app: same motion, from the place and with the speed the strip has. Five quick presses are one long way.
- Visible month = the real rows all the time: focus and selection never wait. Month that is left = its own old rows in an `inert` picture, no dates, no ids. At rest: one month, no inline styles, no frames.
- Far month: one step, whatever the way.
- Several grids side by side = one strip: distance of two grids is one step; the second month moves into the first place. Grids under each other: one strip each.
- 5 → 6 weeks: layout gets its final height at once, the lower edge and what follows below move with a transform. Real height of the grid animated (a layout per frame) only when a painted box grows along (card, popover) or the grid has an edge of its own. A page that centres the calendar: all parts move by transform, at the rate the browser gives them (`lookAround`).
- Cut where the grids end, also when the calendar is wider than they are.
- Neighbour months are not in the server output and not in the page at rest.
- Not moved: hidden calendar (year list open), hidden page, first render.
- Year list: fades out over 16 px at both edges; same room above the first and below the last year, focused year scrolled clear of it.

## Finger

- Touch and pen, sideways, after 6 px; up and down stays with the page (`touch-action: pan-y pinch-zoom`).
- 1:1. Neighbour rendered when the finger first goes its way, its rows become the real ones.
- Several quick flicks = as many months: a flick counts by what this finger did, not by how far the last month still has to go.
- Release: over 250 px/s goes on in its direction, otherwise the nearer month. At most one page from where it was caught.
- The page changes at release (`onFocusChange` once), not halfway: an app hears only of months somebody chose.
- First / last month: follows a third of the way, comes back.
- Touch on a moving strip holds it. Let go without moving: it goes on. Within a fifth of its place the touch counts for the day under it.
- A swipe never chooses a day.
- Left to the parent: something around that scrolls sideways, a horizontal carousel, card deck, swiped row.

## Title

- Two pictures after the strip. Month's word 7 px up and gone in 110 ms, the next one from below in between 90 and 250 ms. Digits paired by place in their number: the year stays or slides to its new place, only changed digits turn.
- "2026" ↔ "September 2026": year and the arrow beside it slide as one (240 ms, same curve), the word starts at 120, when there is room; back: word gone in 70, year waits 60. No part stands on another at any moment (`tests/calendar-title.browser.test.tsx`, 3 fonts).
- Joined scripts and right-to-left text move whole (`swapText`).
- Several weeks or days: months and year in short form, one line at 180 px: "Sep – Oct 2026", "Dec 2026 – Jan 2027", "December 2026". Parts and order from the formatter; words between month and year ("de", "р.", "г.") left out; the same year once. Accessible name keeps the full dates. Longest measured (14 px, 500, system font, 14 languages): vi 166, fi 157, ar 156, uk 151, ru 148, pt-BR 144, en 141.
- Larger font: the title may wrap, arrows stay (`self-start`).

## Day mark

- Two things glide, 200 ms, and turn on their way: an empty copy of the chosen day (the mark) and a window of its outline over copies of the days in the chosen look. The numbers stand still. Copies exist for the flight, `inert`, inside empty copies of row and cell, so styles that hang on those hold.
- Another day of the same grid: glides. First day, no day, several days: grows / shrinks in place, 160 ms. Month changed in the same step: the new month comes with its mark.
- Day the mark goes to carries `data-mark-away` instead of `data-selected` until it is there: it looks as an unselected day of that app looks. `aria-selected` is right at once.

## Range

- One band per week, filled in reading order from the end that stays; emptied to the side the range goes to. 170 ms, critically damped, turns on its way with the speed it has.
- Two windows inside each other over empty copies of the days: both ends move by a transform, nothing is laid out. Bands lie under the days, the numbers stand still.
- Ends = marks as in the calendar. New first day: both marks run together. First range out of nothing: grows in place. End in another month: leaves over the last day of this one, comes in over the first day of the other.
- Two days beside each other in one week = one pill. A second ground in the colour of such a day lies over the band; how much of it is seen follows from the distance of the ends: all of it from 1.2 days on, none from 2. So it melts, parts and turns with the ends, under a finger too. Sunday and Monday, two months, three days: as before.
- Pressed end of a pill keeps its colour: half a pill gets none of its own.
- Drag: `mode="range"` drags an end, then the months do not follow the finger.
- Month changed: the new one comes with its range, no band runs.
- What a day shows without a range (border, shadow, ground) stays; only what the range adds moves.
- Text colour and weight of days in the middle change at once.

## Under any style

- No size, colour, font or radius in the script. Places and sizes are read when something starts to move, in fractions of a px and in the element's own px (`zoom`, `scale` around the calendar): `motion-box.ts`.
- One read pass per page change, after all writes. The old month goes where the last one lay; the read tells whether that holds. Heights and rates of what lies around are kept as long as step, direction, scale, seat and place of the calendar are the same; otherwise read anew.
- Height of a grid with the other month: asked from the browser once per height (a grid with a height of its own does not move at all).
- Grid with an edge of its own (border, background, shadow): its real height is animated.
- Waits are part of the way (first keyframe), not `delay`: Safari does not begin a delayed animation while script is busy.
- Test: `calendar-motion.browser.test.tsx` "with other styles", 18 styles, first and last moment against rest.
- Not covered: a body stretched by `flex: 1` in a grid of fixed height; `:last-child` on the body of the grid while months move; `table` layout; a rule keyed on `data-date` or `data-today` (the travelling mark carries classes, `data-slot`, `data-selected`, not those); a selected day whose own shadow replaces the focus ring (the ring shows until the mark lands).
- Motion code that does not arrive leaves a calendar that works and stands still.

## Options

| Option | Motion |
| --- | --- |
| `firstDayOfWeek`, `weekdayStyle`, `weeksInMonth`, calendar systems, digits | none of its own |
| `visibleDuration` weeks / days | the shown weeks / days are the page |
| `pageBehavior="single"` | several months move by one |
| `selectionAlignment` | first picture only |
| `selectionMode="multiple"` | marks grow and shrink |
| `isDateUnavailable`, `minValue`, `maxValue` | page past the end resists |
| `isDisabled` | arrows and finger do nothing |
| `isReadOnly`, `isInvalid` | months move, no mark |
| reduced motion | months fade in 120 ms, a finger still pulls, rest at once |

## API

- cdk: `Calendar motion={attachCalendarMotion}` from `@rivetjs/cdk/calendar/motion`, `RangeCalendar motion={attachRangeCalendarMotion}` from `@rivetjs/cdk/range-calendar/motion` (`isDisabled`, `isSwipeable`, `titles`). Not given: as before. The grid and its body have to be boxes (`display: flex` / `grid`).
- ui: on by default. `isAnimated={false}` switches all of it off, `isSwipeable={false}` the finger. Module asked for by the first pointer or key event in a calendar (`data-calendar-motion`, ui `month-mover.ts`): a page nobody touches loads none of it. A mouse is there long before it presses; a first tap on a slow network may change its month at once.

## Sizes and looks

- Arrows 24 → 36, 44 to hit on touch. Header 40 → 42 high with its space below.
- Touch: rows 36 → 44, mark 36 → 40, calendar 252 → up to 308 wide.
- `RangeCalendar`: band and marks 36 with a mouse, 40 on touch (less where a day is narrower), corners of the band at the edge of a week 8 → 12.
- Out of reach (past): pale. Taken (`isDateUnavailable`): pale and struck through. Was the other way round.

## Months and years (slice 3)

- One calendar, three views: `days` → `months` → `years`. Title is the button: one press, one view further out. A pressed month or year is one view further in.
- Paging months or years moves nothing in the days: `focusedValue` / `onFocusChange` hear only of a month somebody chose. Escape: back to the days as they were.
- Month tiles: 3 across, as many as the year has (12, 13). Year tiles: 4 across, 20 to a page, page starts at a multiple of 20 of the own calendar system. Tiles fill the height of the days: nothing around the calendar moves.
- Tiles are made when a view first opens. Server: only the empty layer.
- Year list (`YearPicker*`): same camera, days ↔ years without months between. The list is centred on the year before anything moves; its years move, the list keeps its scroll place. Year scrolled away before Escape: the days come over the edge it is behind. Years 44 px high for a finger.
- First tap on a cold page: old picture is held until the module is there, 250 ms at most; later than that the views fade.

| From → to | Stays put | Leaves, where to | Comes, out of what | Order and ms | Interrupted halfway |
| --- | --- | --- | --- | --- | --- |
| Title pressed: days → months → years | calendar, arrows | days shrink into their month, gone at 130; word of the month 7 px up | tiles around it, 1.9 → 1, from 70 on; year slides to the start of the title | one spring, 280 | turns from the size and speed it has |
| Month / year pressed | calendar, arrows | other tiles past the edges | days out of the pressed tile | same spring back | turns |
| Next year among months | tiles, words | | digits of the year; mark fades over | 200 | new year at once, digits go on |
| Next years | | shown years to the side | next ones beside them | 260 | from place and speed |
| First / last page | tiles | | arrow pale | 120 | |
| Reduced motion | | | view fades in, 120 | | |

## Week that opens (slice 3)

- Only a calendar that is given `isExpanded`, `defaultExpanded` or `onExpandedChange` opens and closes: the others keep the fixed `visibleDuration` they were made with. `Calendar.ExpandTrigger` without one of the three throws.
- `isExpanded={false}`: the week of the focused day. `Calendar.ExpandTrigger` under the grid: press, key or pull.
- Built on `visibleDuration`: weeks 1 ↔ what the calendar shows otherwise.
- Which week stays: the one of the chosen day, else of today, else the first of the month shown.
- Finger 1:1, past either end a third of the way. Release: over 250 px/s goes on in its direction, otherwise the nearer end. `onExpandedChange` at release, once.

| From → to | Stays put | Leaves, where to | Comes, out of what | Order and ms | Interrupted halfway |
| --- | --- | --- | --- | --- | --- |
| Week → month | weekdays, handle under the finger | | weeks from behind the upper and the lower edge; what is below moves on | finger 1:1, then 280 | turns |
| Month → week | weekdays | other weeks behind the edges | | same | turns |
| Title | year | days of the week | month | with the release | |

## Uses (slice 3)

```tsx
// 1 Plain
<Calendar.Header>
  <Calendar.ViewTrigger />
  <Calendar.NavButton slot="previous" />
  <Calendar.NavButton slot="next" />
</Calendar.Header>
<Calendar.Grid>…</Calendar.Grid>
<Calendar.MonthGrid />
<Calendar.YearGrid />

// 2 Other order, no years, own element between
<Calendar.Header><Calendar.NavButton slot="previous" /><Calendar.ViewTrigger /><Calendar.NavButton slot="next" /></Calendar.Header>
<Calendar.Grid>…</Calendar.Grid>
<Presets />
<Calendar.MonthGrid />

// 3 One region redrawn
<Calendar.ViewTrigger>{(view) => <>{view.title()} <Icon icon={ChevronsUpDown} /></>}</Calendar.ViewTrigger>

// 4 One tile drawn differently
<Calendar.MonthGrid>
  {(month) => <Calendar.MonthCell month={month()}>{(tile) => <>{tile.defaultChildren()}{isBusy(tile.date()) ? <Dot /> : null}</>}</Calendar.MonthCell>}
</Calendar.MonthGrid>

// 5 Own words, own format
<Calendar.ViewTrigger aria-label="Choose a month" />
<Calendar.MonthGrid format="long" class="grid-cols-2" />

// 6 Own element
<Calendar.MonthCell month={month()} render={(attrs) => <button {...attrs} />} />

// 7 State outside and deep inside
<Calendar defaultView="years" onViewChange={setView}>…</Calendar>
const view = useCalendarView(); // view.view(), view.title()

// 8 Own button
<Button onPress={() => view.setView("days")}>Done</Button>
<Calendar isExpanded={open()} onExpandedChange={setOpen}>…</Calendar>

// 9 Own class and style on every visible piece, while it moves
<Calendar.MonthCell month={month()} class="rounded-none font-serif" />
<Calendar.ExpandTrigger class="h-8" />
```

## Who writes the DOM (slice 3)

| Element | Text by | Attributes and style by | App's own content here | Missing |
| --- | --- | --- | --- | --- |
| Title of the view | ui; its letters `swapText` while they change | ui | stays, nothing is written into it | no title moves |
| View trigger | app or ui | ui `aria-label`, `disabled` | stays | `view` from outside still works |
| Layer of months / years | – | ui `data-open`, `inert`; cdk place and height, `transform` + `opacity` of its stage while it moves | tiles of the app move as ours | title stops one view earlier |
| Tile | ui | ui `data-selected`, `data-current`, `tabindex` | stays | – |
| Day grids | calendar | cdk `transform`, `opacity`, `visibility` while it moves | – | – |
| Expand trigger | – | ui `aria-expanded` | stays | `isExpanded` from outside still works |
| Weeks, grid | calendar | cdk `transform` while it moves | – | – |
