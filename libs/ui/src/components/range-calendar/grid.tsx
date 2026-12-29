// Ported from HeroUI v3.2.6 packages/react/src/components/range-calendar/range-calendar.tsx (Apache-2.0, © 2025 NextUI Inc.; modified).
import {
  CalendarGrid as CalendarGridPrimitive,
  CalendarGridBody as CalendarGridBodyPrimitive,
  CalendarGridHeader as CalendarGridHeaderPrimitive,
  CalendarHeaderCell as CalendarHeaderCellPrimitive,
} from "@rivetjs/cdk/calendar";
import type {
  CalendarGridBodyProps as CalendarGridBodyPrimitiveProps,
  CalendarGridHeaderProps as CalendarGridHeaderPrimitiveProps,
  CalendarGridProps as CalendarGridPrimitiveProps,
  CalendarHeaderCellProps as CalendarHeaderCellPrimitiveProps,
} from "@rivetjs/cdk/calendar";
import { useContext } from "@rivetjs/reactivity";
import { Provider } from "@rivetjs/runtime/dom";
import type { JSX } from "@rivetjs/runtime/jsx-runtime";

import { composeSlotClassName } from "../../utils/compose.tsx";
import { splitLive } from "../../utils/live.tsx";
import { DayViewBody, DayViewHeader, hasWeekRows } from "../calendar/day-view.tsx";
import { useCalendarOrRangeState } from "../calendar-year-picker/use-calendar-state.ts";
import { RangeCalendarContext, slotsOf } from "./context.ts";
import type { RangeCalendarContextValue } from "./context.ts";

/** Props of the table with the days. */
export interface RangeCalendarGridProps extends CalendarGridPrimitiveProps {}

/** One month, or as many days as the calendar shows. `offset` makes it the month after. */
export const RangeCalendarGrid = (props: RangeCalendarGridProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "weekdayStyle"]);
  const context = useContext(RangeCalendarContext);
  const weekdayStyle = local.weekdayStyle ?? "short";
  const inGrid: RangeCalendarContextValue = {
    ...context,
    dayView: context.dayView && { ...context.dayView, weekdayStyle },
  };
  /** The table, in a function: JSX makes its elements at once, and its parts need the provider around them. */
  const content = () => (
    <CalendarGridPrimitive
      data-slot="range-calendar-grid"
      weekdayStyle={weekdayStyle}
      {...(rest as object)}
      class={composeSlotClassName(slotsOf(context)?.grid, local.class)}
    >
      {local.children}
    </CalendarGridPrimitive>
  );
  return (
    <Provider token={RangeCalendarContext} value={inGrid}>
      {content()}
    </Provider>
  );
};

/** Props of the row with the names of the weekdays. */
export interface RangeCalendarGridHeaderProps extends CalendarGridHeaderPrimitiveProps {}

/** The names of the weekdays over the days. */
export const RangeCalendarGridHeader = (props: RangeCalendarGridHeaderProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class"]);
  const context = useContext(RangeCalendarContext);
  const { dayView } = context;
  /** Our class and the one of the app. */
  const cls = () => composeSlotClassName(slotsOf(context)?.gridHeader, local.class);

  if (hasWeekRows(dayView) && typeof local.children === "function") {
    const state = useCalendarOrRangeState();
    return (
      <DayViewHeader class={cls()} data-slot="range-calendar-grid-header" dayView={dayView} state={state}>
        {local.children}
      </DayViewHeader>
    );
  }
  return (
    <CalendarGridHeaderPrimitive data-slot="range-calendar-grid-header" {...(rest as object)} class={cls()}>
      {local.children}
    </CalendarGridHeaderPrimitive>
  );
};

/** Props of the rows with the days. */
export interface RangeCalendarGridBodyProps extends CalendarGridBodyPrimitiveProps {}

/** The days, a row for each week. */
export const RangeCalendarGridBody = (props: RangeCalendarGridBodyProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class"]);
  const context = useContext(RangeCalendarContext);
  const { dayView } = context;
  /** Our class and the one of the app. */
  const cls = () => composeSlotClassName(slotsOf(context)?.gridBody, local.class);

  if (hasWeekRows(dayView) && typeof local.children === "function") {
    const state = useCalendarOrRangeState();
    return (
      <DayViewBody class={cls()} data-slot="range-calendar-grid-body" dayView={dayView} state={state}>
        {local.children}
      </DayViewBody>
    );
  }
  return (
    <CalendarGridBodyPrimitive data-slot="range-calendar-grid-body" {...(rest as object)} class={cls()}>
      {local.children}
    </CalendarGridBodyPrimitive>
  );
};

/** Props of the name of one weekday. */
export interface RangeCalendarHeaderCellProps extends CalendarHeaderCellPrimitiveProps {}

/** The name of one weekday. */
export const RangeCalendarHeaderCell = (props: RangeCalendarHeaderCellProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class"]);
  const context = useContext(RangeCalendarContext);
  return (
    <CalendarHeaderCellPrimitive
      data-slot="range-calendar-header-cell"
      {...(rest as object)}
      class={composeSlotClassName(slotsOf(context)?.headerCell, local.class)}
    />
  );
};
