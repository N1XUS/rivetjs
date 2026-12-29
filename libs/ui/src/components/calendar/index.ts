// Ported from HeroUI v3.2.6 packages/react/src/components/calendar/index.ts (Apache-2.0, © 2025 NextUI Inc.; modified).
import {
  CalendarExpandTrigger,
  CalendarMonthCell,
  CalendarMonthGrid,
  CalendarViewTrigger,
  CalendarYearCell,
  CalendarYearGrid,
} from "../calendar-view/index.ts";
import type {
  CalendarExpandTriggerProps,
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
import { CalendarCell, CalendarCellIndicator } from "./cell.tsx";
import type { CalendarCellIndicatorProps, CalendarCellProps } from "./cell.tsx";
import { CalendarGrid, CalendarGridBody, CalendarGridHeader, CalendarHeaderCell } from "./grid.tsx";
import type {
  CalendarGridBodyProps,
  CalendarGridHeaderProps,
  CalendarGridProps,
  CalendarHeaderCellProps,
} from "./grid.tsx";
import { CalendarHeader, CalendarHeading, CalendarNavButton } from "./header.tsx";
import type { CalendarHeaderProps, CalendarHeadingProps, CalendarNavButtonProps } from "./header.tsx";
import { CalendarRoot } from "./root.tsx";
import type { CalendarRootProps } from "./root.tsx";

/** A calendar to choose days in. */
// Written without a cast: the build follows `Object.assign` to find out what `<Calendar>` renders, and stops at `as`.
export const Calendar = Object.assign(CalendarRoot, {
  Root: CalendarRoot,
  Header: CalendarHeader,
  Heading: CalendarHeading,
  NavButton: CalendarNavButton,
  Grid: CalendarGrid,
  GridHeader: CalendarGridHeader,
  GridBody: CalendarGridBody,
  HeaderCell: CalendarHeaderCell,
  Cell: CalendarCell,
  CellIndicator: CalendarCellIndicator,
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
  ExpandTrigger: CalendarExpandTrigger,
});

/** The props of all parts by name, such as `Calendar["RootProps"]`. */
export type Calendar = {
  Props: CalendarRootProps;
  RootProps: CalendarRootProps;
  HeaderProps: CalendarHeaderProps;
  HeadingProps: CalendarHeadingProps;
  NavButtonProps: CalendarNavButtonProps;
  GridProps: CalendarGridProps;
  GridHeaderProps: CalendarGridHeaderProps;
  GridBodyProps: CalendarGridBodyProps;
  HeaderCellProps: CalendarHeaderCellProps;
  CellProps: CalendarCellProps;
  CellIndicatorProps: CalendarCellIndicatorProps;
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
  ExpandTriggerProps: CalendarExpandTriggerProps;
};

export type { CalendarSelectionMode } from "@rivetjs/cdk/calendar";
export { calendarVariants } from "../../../styles/src/components/calendar/index.ts";
export type { CalendarVariants } from "../../../styles/src/components/calendar/index.ts";
export { useCalendarOrRangeState, useYearPicker, YearPickerContext } from "../calendar-year-picker/index.ts";
export type { YearPickerContextValue } from "../calendar-year-picker/index.ts";
export * from "./cell.tsx";
export * from "./grid.tsx";
export * from "./header.tsx";
export * from "./root.tsx";
export type { CalendarRootProps as CalendarProps } from "./root.tsx";
