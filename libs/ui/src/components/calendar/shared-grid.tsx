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
import { SharedCalendarContext } from "./shared-context.ts";
import type { SharedCalendar } from "./shared-context.ts";
import { DayViewBody, DayViewHeader, hasWeekRows } from "./day-view.tsx";

/** Makes the table with the days: one month, or as many days as the calendar shows. */
export const calendarGrid =
  (dataSlot: string) =>
  (props: CalendarGridPrimitiveProps): JSX.Element => {
    const [local, rest] = splitLive(props, ["children", "class", "weekdayStyle"]);
    const context = useContext(SharedCalendarContext);
    const weekdayStyle = local.weekdayStyle ?? "short";
    const inGrid: SharedCalendar = {
      ...context,
      dayView: context.dayView && { ...context.dayView, weekdayStyle },
    };
    /** The table, in a function: JSX makes its elements at once, and its parts need the provider around them. */
    const content = () => (
      <CalendarGridPrimitive
        data-slot={dataSlot}
        weekdayStyle={weekdayStyle}
        {...(rest as object)}
        class={composeSlotClassName(context.slots?.().grid, local.class)}
      >
        {local.children}
      </CalendarGridPrimitive>
    );
    return (
      <Provider token={SharedCalendarContext} value={inGrid}>
        {content()}
      </Provider>
    );
  };

/** Makes the row with the names of the weekdays over the days. */
export const calendarGridHeader =
  (dataSlot: string) =>
  (props: CalendarGridHeaderPrimitiveProps): JSX.Element => {
    const [local, rest] = splitLive(props, ["children", "class"]);
    const context = useContext(SharedCalendarContext);
    const { dayView } = context;
    /** Our class and the one of the app. */
    const cls = () => composeSlotClassName(context.slots?.().gridHeader, local.class);

    if (hasWeekRows(dayView) && typeof local.children === "function") {
      const state = useCalendarOrRangeState();
      return (
        <DayViewHeader class={cls()} data-slot={dataSlot} dayView={dayView} state={state}>
          {local.children}
        </DayViewHeader>
      );
    }
    return (
      <CalendarGridHeaderPrimitive data-slot={dataSlot} {...(rest as object)} class={cls()}>
        {local.children}
      </CalendarGridHeaderPrimitive>
    );
  };

/** Makes the days, a row for each week. */
export const calendarGridBody =
  (dataSlot: string) =>
  (props: CalendarGridBodyPrimitiveProps): JSX.Element => {
    const [local, rest] = splitLive(props, ["children", "class"]);
    const context = useContext(SharedCalendarContext);
    const { dayView } = context;
    /** Our class and the one of the app. */
    const cls = () => composeSlotClassName(context.slots?.().gridBody, local.class);

    if (hasWeekRows(dayView) && typeof local.children === "function") {
      const state = useCalendarOrRangeState();
      return (
        <DayViewBody class={cls()} data-slot={dataSlot} dayView={dayView} state={state}>
          {local.children}
        </DayViewBody>
      );
    }
    return (
      <CalendarGridBodyPrimitive data-slot={dataSlot} {...(rest as object)} class={cls()}>
        {local.children}
      </CalendarGridBodyPrimitive>
    );
  };

/** Makes the name of one weekday. */
export const calendarHeaderCell =
  (dataSlot: string) =>
  (props: CalendarHeaderCellPrimitiveProps): JSX.Element => {
    const [local, rest] = splitLive(props, ["class"]);
    const context = useContext(SharedCalendarContext);
    return (
      <CalendarHeaderCellPrimitive
        data-slot={dataSlot}
        {...(rest as object)}
        class={composeSlotClassName(context.slots?.().headerCell, local.class)}
      />
    );
  };
