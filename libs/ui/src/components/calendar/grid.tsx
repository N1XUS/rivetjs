// Ported from HeroUI v3.2.6 packages/react/src/components/calendar/calendar.tsx (Apache-2.0, © 2025 NextUI Inc.; modified).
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
import { useCalendarOrRangeState } from "../calendar-year-picker/use-calendar-state.ts";
import { CalendarContext, slotsOf } from "./context.ts";
import type { CalendarContextValue } from "./context.ts";
import { DayViewBody, DayViewHeader, hasWeekRows } from "./day-view.tsx";

/** Props of the table with the days. */
export interface CalendarGridProps extends CalendarGridPrimitiveProps {}

/** One month, or as many days as the calendar shows. `offset` makes it the month after. */
export const CalendarGrid = (props: CalendarGridProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "weekdayStyle"]);
  const context = useContext(CalendarContext);
  const weekdayStyle = local.weekdayStyle ?? "short";
  const inGrid: CalendarContextValue = {
    ...context,
    dayView: context.dayView && { ...context.dayView, weekdayStyle },
  };
  /** The table, in a function: JSX makes its elements at once, and its parts need the provider around them. */
  const content = () => (
    <CalendarGridPrimitive
      data-slot="calendar-grid"
      weekdayStyle={weekdayStyle}
      {...(rest as object)}
      class={composeSlotClassName(slotsOf(context)?.grid, local.class)}
    >
      {local.children}
    </CalendarGridPrimitive>
  );
  return (
    <Provider token={CalendarContext} value={inGrid}>
      {content()}
    </Provider>
  );
};

/** Props of the row with the names of the weekdays. */
export interface CalendarGridHeaderProps extends CalendarGridHeaderPrimitiveProps {}

/** The names of the weekdays over the days. */
export const CalendarGridHeader = (props: CalendarGridHeaderProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class"]);
  const context = useContext(CalendarContext);
  const { dayView } = context;
  /** Our class and the one of the app. */
  const cls = () => composeSlotClassName(slotsOf(context)?.gridHeader, local.class);

  if (hasWeekRows(dayView) && typeof local.children === "function") {
    const state = useCalendarOrRangeState();
    return (
      <DayViewHeader class={cls()} data-slot="calendar-grid-header" dayView={dayView} state={state}>
        {local.children}
      </DayViewHeader>
    );
  }
  return (
    <CalendarGridHeaderPrimitive data-slot="calendar-grid-header" {...(rest as object)} class={cls()}>
      {local.children}
    </CalendarGridHeaderPrimitive>
  );
};

/** Props of the rows with the days. */
export interface CalendarGridBodyProps extends CalendarGridBodyPrimitiveProps {}

/** The days, a row for each week. */
export const CalendarGridBody = (props: CalendarGridBodyProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class"]);
  const context = useContext(CalendarContext);
  const { dayView } = context;
  /** Our class and the one of the app. */
  const cls = () => composeSlotClassName(slotsOf(context)?.gridBody, local.class);

  if (hasWeekRows(dayView) && typeof local.children === "function") {
    const state = useCalendarOrRangeState();
    return (
      <DayViewBody class={cls()} data-slot="calendar-grid-body" dayView={dayView} state={state}>
        {local.children}
      </DayViewBody>
    );
  }
  return (
    <CalendarGridBodyPrimitive data-slot="calendar-grid-body" {...(rest as object)} class={cls()}>
      {local.children}
    </CalendarGridBodyPrimitive>
  );
};

/** Props of the name of one weekday. */
export interface CalendarHeaderCellProps extends CalendarHeaderCellPrimitiveProps {}

/** The name of one weekday. */
export const CalendarHeaderCell = (props: CalendarHeaderCellProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class"]);
  const context = useContext(CalendarContext);
  return (
    <CalendarHeaderCellPrimitive
      data-slot="calendar-header-cell"
      {...(rest as object)}
      class={composeSlotClassName(slotsOf(context)?.headerCell, local.class)}
    />
  );
};
