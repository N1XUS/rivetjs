// Ported from HeroUI v3.2.6 packages/react/src/components/calendar/calendar.tsx (Apache-2.0, © 2025 NextUI Inc.; modified).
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
import { CalendarContext, slotsOf } from "./context.ts";

/** Props of one day in the grid. */
export interface CalendarCellProps extends CalendarCellPrimitiveProps {}

/** One day to choose. The cdk writes its number when you give no content of yours. */
export const CalendarCell = (props: CalendarCellProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class"]);
  const context = useContext(CalendarContext);
  /** Our class and the one of the app, which may depend on the state of the day. */
  const classOf = () => composeTwRenderProps(local.class as never, slotsOf(context)?.cell());
  const cls = hasLiveProp(local, ["class"])
    ? (values: CalendarCellRenderProps) => renderClass(classOf(), values)
    : classOf();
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
> extends DOMRenderProps<E, undefined> {
  /** Something inside of the dot. @default empty */
  children?: Content;
  /** Added to our classes, and wins over them. */
  class?: string;
}

/** The props of the mark as the element takes them. */
type IndicatorElementProps = CalendarCellIndicatorProps &
  Omit<JSX.IntrinsicElements["span"], "children" | "class">;

/** A dot under the number of a day that has something to it, such as an appointment. */
export const CalendarCellIndicator = <E extends keyof JSX.IntrinsicElements = "span">(
  props: CalendarCellIndicatorProps<E> & JSX.IntrinsicElements[E],
): JSX.Element => {
  const [local, rest] = splitLive(props as IndicatorElementProps, ["class"]);
  const context = useContext(CalendarContext);
  return (
    <dom.span
      aria-hidden="true"
      class={composeSlotClassName(slotsOf(context)?.cellIndicator, local.class)}
      data-slot="calendar-cell-indicator"
      {...(rest as object)}
    />
  );
};
