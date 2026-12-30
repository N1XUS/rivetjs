// Ported from HeroUI v3.2.6 packages/react/src/components/calendar/calendar.tsx (Apache-2.0, © 2025 NextUI Inc.; modified).
import type {
  CalendarGridBodyProps as CalendarGridBodyPrimitiveProps,
  CalendarGridHeaderProps as CalendarGridHeaderPrimitiveProps,
  CalendarGridProps as CalendarGridPrimitiveProps,
  CalendarHeaderCellProps as CalendarHeaderCellPrimitiveProps,
} from "@rivetjs/cdk/calendar";
import type { JSX } from "@rivetjs/runtime/jsx-runtime";

import { calendarGrid, calendarGridBody, calendarGridHeader, calendarHeaderCell } from "./shared-grid.tsx";

/** Props of the table with the days. */
export interface CalendarGridProps extends CalendarGridPrimitiveProps {}

/** One month, or as many days as the calendar shows. `offset` makes it the month after. */
export const CalendarGrid: (props: CalendarGridProps) => JSX.Element = calendarGrid("calendar-grid");

/** Props of the row with the names of the weekdays. */
export interface CalendarGridHeaderProps extends CalendarGridHeaderPrimitiveProps {}

/** The names of the weekdays over the days. */
export const CalendarGridHeader: (props: CalendarGridHeaderProps) => JSX.Element =
  calendarGridHeader("calendar-grid-header");

/** Props of the rows with the days. */
export interface CalendarGridBodyProps extends CalendarGridBodyPrimitiveProps {}

/** The days, a row for each week. */
export const CalendarGridBody: (props: CalendarGridBodyProps) => JSX.Element =
  calendarGridBody("calendar-grid-body");

/** Props of the name of one weekday. */
export interface CalendarHeaderCellProps extends CalendarHeaderCellPrimitiveProps {}

/** The name of one weekday. */
export const CalendarHeaderCell: (props: CalendarHeaderCellProps) => JSX.Element =
  calendarHeaderCell("calendar-header-cell");
