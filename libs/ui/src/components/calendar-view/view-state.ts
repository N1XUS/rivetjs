import { showView, viewTitle } from "@rivetjs/cdk/calendar/views";
import type { CalendarView } from "@rivetjs/cdk/calendar/views";

import { useCalendarOrRangeState } from "../calendar-year-picker/use-calendar-state.ts";
import { useYearPicker } from "../calendar-year-picker/year-picker-context.ts";

/** The views that lie over the days. */
export type FarView = Exclude<CalendarView, "days">;

/** What a calendar shows, and how to show something else. */
export interface CalendarViewState {
  /** What the calendar shows. Reads. */
  view: () => CalendarView;
  /** Shows the days, the months of the year, or the years. */
  setView: (view: CalendarView) => void;
  /** The words of the title: month and year, the year, the first and the last year. Reads. */
  title: () => string;
}

/** What a calendar shows, for a part of your own inside `Calendar` or `RangeCalendar`. */
export function useCalendarView(): CalendarViewState {
  const state = useCalendarOrRangeState();
  const { views } = useYearPicker();
  const shown: CalendarViewState = {
    view: () => views.view(),
    setView: (view) => showView(state, views, view),
    title: () => viewTitle(state, views),
  };
  return shown;
}
