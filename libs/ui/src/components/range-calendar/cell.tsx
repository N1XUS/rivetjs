// Ported from HeroUI v3.2.6 packages/react/src/components/range-calendar/range-calendar.tsx (Apache-2.0, © 2025 NextUI Inc.; modified).
import { CalendarCell as CalendarCellPrimitive } from "@rivetjs/cdk/calendar";
import type {
  CalendarCellProps as CalendarCellPrimitiveProps,
  CalendarCellRenderProps,
} from "@rivetjs/cdk/calendar";
import { useContext } from "@rivetjs/reactivity";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import { composeTwRenderProps } from "../../utils/compose.tsx";
import { hasLiveProp, liveClass, splitLive } from "../../utils/live.tsx";
import { contentOf } from "../calendar-year-picker/content-of.ts";
import { calendarCellIndicator } from "../calendar/shared-cell-indicator.tsx";
import type { SharedCellIndicatorProps } from "../calendar/shared-cell-indicator.tsx";
import { SharedCalendarContext } from "../calendar/shared-context.ts";

/** Props of one day in the grid. */
export interface RangeCalendarCellProps extends CalendarCellPrimitiveProps {}

/** One day to choose. The cell carries the band of the range, and the round button in it the first and the last day. */
export const RangeCalendarCell = (props: RangeCalendarCellProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class"]);
  const context = useContext(SharedCalendarContext);
  /** Our class and the one of the app, which may depend on the state of the day. */
  const classOf = () => composeTwRenderProps(local.class as never, context.slots?.().cell());
  const cls = liveClass<CalendarCellRenderProps>(hasLiveProp(local, ["class"]), classOf);
  const children = local.children as Content | ((values: CalendarCellRenderProps) => Content);
  return (
    <CalendarCellPrimitive
      data-slot="range-calendar-cell"
      {...(rest as CalendarCellPrimitiveProps)}
      class={cls as never}
    >
      {(values: CalendarCellRenderProps) => (
        <span
          class="range-calendar__cell-button"
          data-disabled={values.isDisabled() ? "true" : undefined}
          data-hovered={values.isHovered() ? "true" : undefined}
          data-pressed={values.isPressed() ? "true" : undefined}
          data-selected={values.isSelectionStart() || values.isSelectionEnd() ? "true" : undefined}
          data-slot="range-calendar-cell-button"
        >
          {children === undefined ? values.formattedDate : contentOf(children, values)}
        </span>
      )}
    </CalendarCellPrimitive>
  );
};

/** Props of the mark under a day. */
export interface RangeCalendarCellIndicatorProps<
  E extends keyof JSX.IntrinsicElements = "span",
> extends SharedCellIndicatorProps<E> {}

/** A dot under the number of a day that has something to it, such as an appointment. */
export const RangeCalendarCellIndicator = calendarCellIndicator("range-calendar-cell-indicator");
