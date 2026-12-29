// Ported from HeroUI v3.2.6 packages/react/src/components/calendar-year-picker/use-calendar-state.ts (Apache-2.0, © 2025 NextUI Inc.; modified).
import { CalendarStateContext, RangeCalendarStateContext } from "@rivetjs/cdk/calendar";
import type { AnyCalendarState } from "@rivetjs/cdk/state/calendar";
import { useContext } from "@rivetjs/reactivity";

/** The state of the calendar around, for a part of your own inside `Calendar` or `RangeCalendar`. */
export function useCalendarOrRangeState(): AnyCalendarState {
  const state = useContext(CalendarStateContext) ?? useContext(RangeCalendarStateContext);
  if (!state) {
    throw new Error("useCalendarOrRangeState must be used within a <Calendar> or <RangeCalendar> component.");
  }
  return state;
}
