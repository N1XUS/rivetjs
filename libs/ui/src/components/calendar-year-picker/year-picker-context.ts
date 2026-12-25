// Ported from HeroUI v3.2.6 packages/react/src/components/calendar-year-picker/year-picker-context.ts (Apache-2.0, © 2025 NextUI Inc.; modified).
// Rivet:
// - `createContext` → `createContext(null)`.
// - The value is a getter object built by Calendar / RangeCalendar: `isYearPickerOpen` reads the controllable state (readers see a
//   boolean, as upstream); `setIsYearPickerOpen` is an inline arrow over that state (resumable). `calendarRef` is a `ref()` signal
//   (accessor `() => element`) instead of a React `RefObject`. Rivet-only `isOpen` accessor: parts bind it (`data-open={() => …}`) so the
//   binding re-runs on change without re-creating the part.
import type { CalendarViews } from "@rivetjs/cdk/calendar/views";
import { createContext, useContext } from "@rivetjs/reactivity";

import type { CalendarExpansion } from "../calendar-view/use-views.ts";

/* -------------------------------------------------------------------------------------------------
 * YearPickerContext
 *
 * Context provided by Calendar (and RangeCalendar) to control year-picker visibility.
 * Internal child components consume this to toggle the year-picker open/close state,
 * keeping the public API clean and wrapper-free.
 * -----------------------------------------------------------------------------------------------*/
interface YearPickerContextValue {
  isYearPickerOpen: boolean;
  setIsYearPickerOpen: (open: boolean) => void;
  /** Rivet: the calendar root element (`ref()` signal; upstream `RefObject`). */
  calendarRef: () => HTMLDivElement | undefined;
  calendarGridSlot: "calendar-grid" | "range-calendar-grid";
  /** Rivet: accessor of `isYearPickerOpen` for bindings. @internal */
  isOpen: () => boolean;
  /** Rivet: days, months, years (`../calendar-view`). @internal */
  views: CalendarViews;
  /** Rivet: of a calendar that opens from a week to its month. @internal */
  expansion?: CalendarExpansion | undefined;
  /** Rivet: `isAnimated` of the calendar. Reads. @internal */
  isAnimated: () => boolean;
}

const YearPickerContext = createContext<YearPickerContextValue | null>(null);

/**
 * Hook to consume YearPickerContext.
 * Must be used inside Calendar or RangeCalendar.
 */
function useYearPicker(): YearPickerContextValue {
  const context = useContext(YearPickerContext);

  if (!context) {
    throw new Error("useYearPicker must be used within a <Calendar> or <RangeCalendar> component.");
  }

  return context;
}

export { YearPickerContext, useYearPicker };
export type { YearPickerContextValue };
