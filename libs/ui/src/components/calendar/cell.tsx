// Ported from HeroUI v3.2.6 packages/react/src/components/calendar/calendar.tsx (Apache-2.0, © 2025 NextUI Inc.; modified).
import { CalendarCell as CalendarCellPrimitive } from "@rivetjs/cdk/calendar";
import type {
  CalendarCellProps as CalendarCellPrimitiveProps,
  CalendarCellRenderProps,
} from "@rivetjs/cdk/calendar";
import { useContext } from "@rivetjs/reactivity";
import type { JSX } from "@rivetjs/runtime/jsx-runtime";

import { composeTwRenderProps } from "../../utils/compose.tsx";
import { hasLiveProp, liveClass, splitLive } from "../../utils/live.tsx";
import { calendarCellIndicator } from "./shared-cell-indicator.tsx";
import type { SharedCellIndicatorProps } from "./shared-cell-indicator.tsx";
import { SharedCalendarContext } from "./shared-context.ts";

/** Props of one day in the grid. */
export interface CalendarCellProps extends CalendarCellPrimitiveProps {}

/** One day to choose. The cdk writes its number when you give no content of yours. */
export const CalendarCell = (props: CalendarCellProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class"]);
  const context = useContext(SharedCalendarContext);
  /** Our class and the one of the app, which may depend on the state of the day. */
  const classOf = () => composeTwRenderProps(local.class as never, context.slots?.().cell());
  const cls = liveClass<CalendarCellRenderProps>(hasLiveProp(local, ["class"]), classOf);
  return (
    <CalendarCellPrimitive
      data-slot="calendar-cell"
      {...(rest as CalendarCellPrimitiveProps)}
      class={cls as never}
    >
      {local.children}
    </CalendarCellPrimitive>
  );
};

/** Props of the mark under a day. */
export interface CalendarCellIndicatorProps<
  E extends keyof JSX.IntrinsicElements = "span",
> extends SharedCellIndicatorProps<E> {}

/** A dot under the number of a day that has something to it, such as an appointment. */
export const CalendarCellIndicator = calendarCellIndicator("calendar-cell-indicator");
