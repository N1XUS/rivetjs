// Ported from HeroUI v3.2.6 packages/react/src/components/range-calendar/range-calendar.tsx (Apache-2.0, © 2025 NextUI Inc.; modified).
import type {
  CalendarGridBodyProps as CalendarGridBodyPrimitiveProps,
  CalendarGridHeaderProps as CalendarGridHeaderPrimitiveProps,
  CalendarGridProps as CalendarGridPrimitiveProps,
  CalendarHeaderCellProps as CalendarHeaderCellPrimitiveProps,
} from "@rivetjs/cdk/calendar";
import type { JSX } from "@rivetjs/runtime/jsx-runtime";

import {
  calendarGrid,
  calendarGridBody,
  calendarGridHeader,
  calendarHeaderCell,
} from "../calendar/shared-grid.tsx";

/** Props of the table with the days. */
export interface RangeCalendarGridProps extends CalendarGridPrimitiveProps {}

/** One month, or as many days as the calendar shows. `offset` makes it the month after. */
export const RangeCalendarGrid: (props: RangeCalendarGridProps) => JSX.Element =
  calendarGrid("range-calendar-grid");

/** Props of the row with the names of the weekdays. */
export interface RangeCalendarGridHeaderProps extends CalendarGridHeaderPrimitiveProps {}

/** The names of the weekdays over the days. */
export const RangeCalendarGridHeader: (props: RangeCalendarGridHeaderProps) => JSX.Element =
  calendarGridHeader("range-calendar-grid-header");

/** Props of the rows with the days. */
export interface RangeCalendarGridBodyProps extends CalendarGridBodyPrimitiveProps {}

/** The days, a row for each week. */
export const RangeCalendarGridBody: (props: RangeCalendarGridBodyProps) => JSX.Element =
  calendarGridBody("range-calendar-grid-body");

/** Props of the name of one weekday. */
export interface RangeCalendarHeaderCellProps extends CalendarHeaderCellPrimitiveProps {}

/** The name of one weekday. */
export const RangeCalendarHeaderCell: (props: RangeCalendarHeaderCellProps) => JSX.Element =
  calendarHeaderCell("range-calendar-header-cell");
