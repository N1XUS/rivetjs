// Ported from HeroUI v3.2.6 packages/react/src/components/calendar-year-picker/index.ts (Apache-2.0, © 2025 NextUI Inc.; modified).
import { CalendarYearPickerCell, CalendarYearPickerGridBody } from "./cell.tsx";
import type { CalendarYearPickerCellProps, CalendarYearPickerGridBodyProps } from "./cell.tsx";
import { CalendarYearPickerGrid } from "./grid.tsx";
import type { CalendarYearPickerGridProps } from "./grid.tsx";
import {
  CalendarYearPickerTrigger,
  CalendarYearPickerTriggerHeading,
  CalendarYearPickerTriggerIndicator,
} from "./trigger.tsx";
import type {
  CalendarYearPickerTriggerHeadingProps,
  CalendarYearPickerTriggerIndicatorProps,
  CalendarYearPickerTriggerProps,
} from "./trigger.tsx";

/** The parts of the year picker by short names. `Calendar` and `RangeCalendar` have them too. */
export const CalendarYearPicker = {
  Trigger: CalendarYearPickerTrigger,
  TriggerHeading: CalendarYearPickerTriggerHeading,
  TriggerIndicator: CalendarYearPickerTriggerIndicator,
  Grid: CalendarYearPickerGrid,
  GridBody: CalendarYearPickerGridBody,
  Cell: CalendarYearPickerCell,
};

/** The props of all parts by name, such as `CalendarYearPicker["GridProps"]`. */
export type CalendarYearPicker = {
  TriggerProps: CalendarYearPickerTriggerProps;
  TriggerHeadingProps: CalendarYearPickerTriggerHeadingProps;
  TriggerIndicatorProps: CalendarYearPickerTriggerIndicatorProps;
  GridProps: CalendarYearPickerGridProps;
  GridBodyProps: CalendarYearPickerGridBodyProps;
  CellProps: CalendarYearPickerCellProps;
};

export { calendarYearPickerVariants } from "../../../styles/src/components/calendar-year-picker/index.ts";
export type { CalendarYearPickerVariants } from "../../../styles/src/components/calendar-year-picker/index.ts";
export * from "./cell.tsx";
export type { CalendarYearPickerCellRenderProps } from "./grid-context.ts";
export * from "./grid.tsx";
export * from "./trigger.tsx";
export { useCalendarOrRangeState } from "./use-calendar-state.ts";
export { useYearPicker, YearPickerContext } from "./year-picker-context.ts";
export type { YearPickerContextValue } from "./year-picker-context.ts";
