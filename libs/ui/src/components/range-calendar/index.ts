// Ported from HeroUI v3.2.6 packages/react/src/components/range-calendar/index.ts (Apache-2.0, © 2025 NextUI Inc.; modified).
import {
  CalendarMonthCell,
  CalendarMonthGrid,
  CalendarViewTrigger,
  CalendarYearCell,
  CalendarYearGrid,
} from "../calendar-view/index.ts";
import type {
  CalendarMonthCellProps,
  CalendarMonthGridProps,
  CalendarViewTriggerProps,
  CalendarYearCellProps,
  CalendarYearGridProps,
} from "../calendar-view/index.ts";
import {
  CalendarYearPickerCell,
  CalendarYearPickerGrid,
  CalendarYearPickerGridBody,
  CalendarYearPickerTrigger,
  CalendarYearPickerTriggerHeading,
  CalendarYearPickerTriggerIndicator,
} from "../calendar-year-picker/index.ts";
import type {
  CalendarYearPickerCellProps,
  CalendarYearPickerGridBodyProps,
  CalendarYearPickerGridProps,
  CalendarYearPickerTriggerHeadingProps,
  CalendarYearPickerTriggerIndicatorProps,
  CalendarYearPickerTriggerProps,
} from "../calendar-year-picker/index.ts";
import { RangeCalendarCell, RangeCalendarCellIndicator } from "./cell.tsx";
import type { RangeCalendarCellIndicatorProps, RangeCalendarCellProps } from "./cell.tsx";
import {
  RangeCalendarGrid,
  RangeCalendarGridBody,
  RangeCalendarGridHeader,
  RangeCalendarHeaderCell,
} from "./grid.tsx";
import type {
  RangeCalendarGridBodyProps,
  RangeCalendarGridHeaderProps,
  RangeCalendarGridProps,
  RangeCalendarHeaderCellProps,
} from "./grid.tsx";
import { RangeCalendarHeader, RangeCalendarHeading, RangeCalendarNavButton } from "./header.tsx";
import type {
  RangeCalendarHeaderProps,
  RangeCalendarHeadingProps,
  RangeCalendarNavButtonProps,
} from "./header.tsx";
import { RangeCalendarRoot } from "./root.tsx";
import type { RangeCalendarRootProps } from "./root.tsx";

/** A calendar to choose a range of days in, from its first to its last. */
// Written without a cast: the build follows `Object.assign` to find out what `<RangeCalendar>` renders, and stops at `as`.
export const RangeCalendar = Object.assign(RangeCalendarRoot, {
  Root: RangeCalendarRoot,
  Header: RangeCalendarHeader,
  Heading: RangeCalendarHeading,
  NavButton: RangeCalendarNavButton,
  Grid: RangeCalendarGrid,
  GridHeader: RangeCalendarGridHeader,
  GridBody: RangeCalendarGridBody,
  HeaderCell: RangeCalendarHeaderCell,
  Cell: RangeCalendarCell,
  CellIndicator: RangeCalendarCellIndicator,
  YearPickerTrigger: CalendarYearPickerTrigger,
  YearPickerTriggerHeading: CalendarYearPickerTriggerHeading,
  YearPickerTriggerIndicator: CalendarYearPickerTriggerIndicator,
  YearPickerGrid: CalendarYearPickerGrid,
  YearPickerGridBody: CalendarYearPickerGridBody,
  YearPickerCell: CalendarYearPickerCell,
  ViewTrigger: CalendarViewTrigger,
  MonthGrid: CalendarMonthGrid,
  MonthCell: CalendarMonthCell,
  YearGrid: CalendarYearGrid,
  YearCell: CalendarYearCell,
});

/** The props of all parts by name, such as `RangeCalendar["RootProps"]`. */
export type RangeCalendar = {
  Props: RangeCalendarRootProps;
  RootProps: RangeCalendarRootProps;
  HeaderProps: RangeCalendarHeaderProps;
  HeadingProps: RangeCalendarHeadingProps;
  NavButtonProps: RangeCalendarNavButtonProps;
  GridProps: RangeCalendarGridProps;
  GridHeaderProps: RangeCalendarGridHeaderProps;
  GridBodyProps: RangeCalendarGridBodyProps;
  HeaderCellProps: RangeCalendarHeaderCellProps;
  CellProps: RangeCalendarCellProps;
  CellIndicatorProps: RangeCalendarCellIndicatorProps;
  YearPickerTriggerProps: CalendarYearPickerTriggerProps;
  YearPickerTriggerHeadingProps: CalendarYearPickerTriggerHeadingProps;
  YearPickerTriggerIndicatorProps: CalendarYearPickerTriggerIndicatorProps;
  YearPickerGridProps: CalendarYearPickerGridProps;
  YearPickerGridBodyProps: CalendarYearPickerGridBodyProps;
  YearPickerCellProps: CalendarYearPickerCellProps;
  ViewTriggerProps: CalendarViewTriggerProps;
  MonthGridProps: CalendarMonthGridProps;
  MonthCellProps: CalendarMonthCellProps;
  YearGridProps: CalendarYearGridProps;
  YearCellProps: CalendarYearCellProps;
};

export { rangeCalendarVariants } from "../../../styles/src/components/range-calendar/index.ts";
export type { RangeCalendarVariants } from "../../../styles/src/components/range-calendar/index.ts";
export { useCalendarOrRangeState, useYearPicker, YearPickerContext } from "../calendar-year-picker/index.ts";
export type { YearPickerContextValue } from "../calendar-year-picker/index.ts";
export * from "./cell.tsx";
export * from "./grid.tsx";
export * from "./header.tsx";
export * from "./root.tsx";
export type { RangeCalendarRootProps as RangeCalendarProps } from "./root.tsx";
