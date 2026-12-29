import { Button as ButtonPrimitive } from "@rivetjs/cdk/button";
import type { ButtonProps as ButtonPrimitiveProps } from "@rivetjs/cdk/button";
import { calendarHeadingProps } from "@rivetjs/cdk/calendar/behaviour";
import { showView, viewLabel, viewTitle } from "@rivetjs/cdk/calendar/views";
import type { CalendarHeadingFormatOptions } from "@rivetjs/cdk/calendar/views";
import { isCalendarDisabled } from "@rivetjs/cdk/state/calendar";
import { Icon } from "@rivetjs/kit/icon";
import { untrack } from "@rivetjs/reactivity";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";
import { ChevronRight } from "lucide";

import type { CalendarViewVariants } from "../../../styles/src/components/calendar-view/index.ts";
import { composeTwRenderProps } from "../../utils/compose.tsx";
import { renderChildren, splitLive } from "../../utils/live.tsx";
import { useCalendarOrRangeState } from "../calendar-year-picker/use-calendar-state.ts";
import { useYearPicker } from "../calendar-year-picker/year-picker-context.ts";
import { viewSlots } from "./slots.ts";
import type { CalendarViewState } from "./view-state.ts";

/** What a function child of the title can read and do. */
export interface CalendarViewTriggerRenderProps extends CalendarViewState {
  /** The title and the arrow that we draw. */
  defaultChildren: () => Content;
}

/** Props of the title that leads to months and years. */
export interface CalendarViewTriggerProps
  extends Omit<ButtonPrimitiveProps, "children">, CalendarViewVariants {
  /** How the title is written. */
  format?: CalendarHeadingFormatOptions;
  /** Words of yours, or a function that gets what the calendar shows. @default our title and arrow */
  children?: Content | ((values: CalendarViewTriggerRenderProps) => Content);
}

/** The title of a calendar as a button: from the days to the months of the year, from there to the years. */
export const CalendarViewTrigger = (props: CalendarViewTriggerProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "format", "isDisabled", "onPress"]);
  const state = useCalendarOrRangeState();
  const { views, expansion } = useYearPicker();
  /** The words of the title. */
  const title = (): string => viewTitle(state, views, local.format);
  /** What a screen reader says: the title with its full dates, and what a press leads to. */
  const name = (): string => {
    const isDays = views.view() === "days";
    return `${isDays ? calendarHeadingProps({}, state) : title()}, ${viewLabel(state, isDays ? "months" : "years")}`;
  };
  /** Shows the next view further away. A calendar of one week opens to its month first. */
  const goFurther = (): void => {
    const isDays = untrack(views.view) === "days";
    if (isDays && expansion && !untrack(expansion.isExpanded)) expansion.setExpanded(true);
    else showView(state, views, isDays ? "months" : "years");
  };
  const values: CalendarViewTriggerRenderProps = {
    view: () => views.view(),
    setView: (view) => showView(state, views, view),
    title,
    defaultChildren: () => (
      <>
        <span class={viewSlots().title()} data-slot="calendar-view-title">
          {title()}
        </span>
        <span aria-hidden="true" class={viewSlots().indicator()} data-slot="calendar-view-indicator">
          <Icon icon={ChevronRight} height="1em" width="1em" />
        </span>
      </>
    ),
  };
  const cls = composeTwRenderProps(local.class as never, viewSlots().trigger());
  return (
    <ButtonPrimitive
      aria-label={() => name()}
      class={cls as never}
      data-slot="calendar-view-trigger"
      isDisabled={
        (() => local.isDisabled === true || views.view() === "years" || isCalendarDisabled(state)) as never
      }
      slot={null}
      {...(rest as object)}
      onPress={(event) => {
        local.onPress?.(event);
        goFurther();
      }}
    >
      {local.children === undefined ? values.defaultChildren() : renderChildren(local.children, values)}
    </ButtonPrimitive>
  );
};
