// Ported from HeroUI v3.2.6 packages/react/src/components/calendar-year-picker/year-picker-context.ts (Apache-2.0, © 2025 NextUI Inc.; modified).
import type { CalendarViews } from "@rivetjs/cdk/calendar/views";
import { createContext, useContext } from "@rivetjs/reactivity";

import type { CalendarExpansion } from "../calendar-view/use-views.ts";

/** What `Calendar` and `RangeCalendar` share with the parts that show years or months. */
export interface YearPickerContextValue {
  /** Whether the list of years is open. Reads. */
  isYearPickerOpen: boolean;
  /** Opens or closes the list of years. */
  setIsYearPickerOpen: (open: boolean) => void;
  /** The root element of the calendar, `undefined` until it is in the page. */
  calendarRef: () => HTMLDivElement | undefined;
  /** The `data-slot` of the days, which the list of years covers. */
  calendarGridSlot: "calendar-grid" | "range-calendar-grid";
  /** `isYearPickerOpen` as a function, for attributes that follow it. @internal */
  isOpen: () => boolean;
  /** What the calendar shows: days, months or years. @internal */
  views: CalendarViews;
  /** Of a calendar that opens from a week to its month, otherwise nothing. @internal */
  expansion?: CalendarExpansion | undefined;
  /** Whether the calendar moves, as its `isAnimated` says. Reads. @internal */
  isAnimated: () => boolean;
}

/** Connects a calendar with the parts that show years or months. */
export const YearPickerContext = createContext<YearPickerContextValue | null>(null);

/** The year picker of the calendar around, for a part of your own that opens or closes it. */
export function useYearPicker(): YearPickerContextValue {
  const context = useContext(YearPickerContext);
  if (!context) {
    throw new Error("useYearPicker must be used within a <Calendar> or <RangeCalendar> component.");
  }
  return context;
}
