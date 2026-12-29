// Ported from HeroUI v3.2.6 packages/react/src/components/range-calendar/range-calendar.tsx (Apache-2.0, © 2025 NextUI Inc.; modified).
import { CalendarCell as CalendarCellPrimitive } from "@rivetjs/cdk/calendar";
import type {
  CalendarCellProps as CalendarCellPrimitiveProps,
  CalendarCellRenderProps,
} from "@rivetjs/cdk/calendar";
import { useContext } from "@rivetjs/reactivity";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import { composeSlotClassName, composeTwRenderProps } from "../../utils/compose.tsx";
import type { DOMRenderProps } from "../../utils/dom.tsx";
import { dom } from "../../utils/dom.tsx";
import { hasLiveProp, renderClass, splitLive } from "../../utils/live.tsx";
import { contentOf } from "../calendar-year-picker/content-of.ts";
import { RangeCalendarContext, slotsOf } from "./context.ts";

/** Props of one day in the grid. */
export interface RangeCalendarCellProps extends CalendarCellPrimitiveProps {}

/** One day to choose. The cell carries the band of the range, and the round button in it the first and the last day. */
export const RangeCalendarCell = (props: RangeCalendarCellProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class"]);
  const context = useContext(RangeCalendarContext);
  /** Our class and the one of the app, which may depend on the state of the day. */
  const classOf = () => composeTwRenderProps(local.class as never, slotsOf(context)?.cell());
  const cls = hasLiveProp(local, ["class"])
    ? (values: CalendarCellRenderProps) => renderClass(classOf(), values)
    : classOf();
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
> extends DOMRenderProps<E, undefined> {
  /** Something inside of the dot. @default empty */
  children?: Content;
  /** Added to our classes, and wins over them. */
  class?: string;
}

/** The props of the mark as the element takes them. */
type IndicatorElementProps = RangeCalendarCellIndicatorProps &
  Omit<JSX.IntrinsicElements["span"], "children" | "class">;

/** A dot under the number of a day that has something to it, such as an appointment. */
export const RangeCalendarCellIndicator = <E extends keyof JSX.IntrinsicElements = "span">(
  props: RangeCalendarCellIndicatorProps<E> & JSX.IntrinsicElements[E],
): JSX.Element => {
  const [local, rest] = splitLive(props as IndicatorElementProps, ["class"]);
  const context = useContext(RangeCalendarContext);
  return (
    <dom.span
      aria-hidden="true"
      class={composeSlotClassName(slotsOf(context)?.cellIndicator, local.class)}
      data-slot="range-calendar-cell-indicator"
      {...(rest as object)}
    />
  );
};
