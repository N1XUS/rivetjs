// Ported from HeroUI v3.2.6 packages/react/src/components/calendar/calendar-day-view-grid-header.tsx and
// calendar-day-view-grid-body.tsx (Apache-2.0, © 2025 NextUI Inc.; modified).
import { movingRows } from "@rivetjs/cdk/calendar";
import type { CalendarDate } from "@rivetjs/cdk/date";
import { visibleRange } from "@rivetjs/cdk/state/calendar";
import type { AnyCalendarState } from "@rivetjs/cdk/state/calendar";
import { computed, untrack } from "@rivetjs/reactivity";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import { getDayViewGridRows, getDayViewWeekDayLabels } from "../../utils/calendar.ts";
import type { DayOfWeek } from "../../utils/calendar.ts";
import { dom } from "../../utils/dom.tsx";

/** A calendar that shows a number of days, for the grid to lay out. */
export interface DayView {
  /** How many days are shown at once. */
  days: number;
  /** The day a row begins with. @default that of the locale */
  firstDayOfWeek?: DayOfWeek;
  /** How long the names of the weekdays are, as the grid says. */
  weekdayStyle?: "narrow" | "short" | "long";
}

/** Whether so many days are shown that they stand in rows of a week, under the names of the weekdays. */
export const hasWeekRows = (dayView: DayView | undefined): dayView is DayView =>
  !!dayView && dayView.days >= 7;

/** What header and body of a day view need from the part that draws them. */
interface DayViewPartProps {
  /** The classes of the part, with those of the app. */
  class?: string;
  /** Name of the part in the markup: `Calendar` and `RangeCalendar` have their own. */
  "data-slot": string;
  /** The days that are shown and where a row begins. */
  dayView: DayView;
  /** The calendar, for the days that are shown now, the locale and the time zone. */
  state: AnyCalendarState;
}

/** Props of the row with the names of the weekdays. */
interface DayViewHeaderProps extends DayViewPartProps {
  /** Draws the name of one weekday. */
  children: (day: string) => Content;
}

/** The names of the weekdays over a day view. They stay in step with the days below. */
export function DayViewHeader(props: DayViewHeaderProps): JSX.Element {
  const { children, dayView, state } = props;
  const names = computed(() =>
    getDayViewWeekDayLabels(
      visibleRange(state).start,
      state.locale,
      dayView.firstDayOfWeek,
      dayView.weekdayStyle,
      state.timeZone ?? "UTC",
    ),
  );
  return (
    <dom.thead aria-hidden="true" class={props.class} data-slot={props["data-slot"]}>
      <tr>{names().map((day) => children(day))}</tr>
    </dom.thead>
  );
}

/** Props of the rows with the days. */
interface DayViewBodyProps extends DayViewPartProps {
  /** Draws the cell of one day. */
  children: (date: CalendarDate) => Content;
}

/** The days of a day view in rows of a week. They slide when the calendar pages, like the months do. */
export function DayViewBody(props: DayViewBodyProps): JSX.Element {
  const { children, dayView, state } = props;
  const firstDay = computed(() => visibleRange(state).start.toString());
  /** Draws the rows for the days `view` shows. The motion also asks for those of a neighbouring page. */
  const makeRows = (view: AnyCalendarState) =>
    untrack(() => {
      const { start, end } = visibleRange(view);
      return getDayViewGridRows(start, end, view.locale, dayView.firstDayOfWeek).map((week) => (
        <tr>{week.map((date) => (date ? children(date as CalendarDate) : <td />))}</tr>
      ));
    });
  const body = movingRows<HTMLTableSectionElement>(state, firstDay, makeRows, undefined);
  return (
    <dom.tbody ref={body.ref as never} class={props.class} data-slot={props["data-slot"]}>
      {body.rows()}
    </dom.tbody>
  );
}
