// Ported from HeroUI v3.2.6 packages/react/src/components/calendar-year-picker/calendar-year-picker.tsx (Apache-2.0, © 2025 NextUI Inc.; modified).
import { Button as ButtonPrimitive } from "@rivetjs/cdk/button";
import type { ButtonProps as ButtonPrimitiveProps } from "@rivetjs/cdk/button";
import { calendarHeadingProps } from "@rivetjs/cdk/calendar/behaviour";
import type { CalendarHeadingFormatOptions } from "@rivetjs/cdk/calendar/behaviour";
import type { DateDuration } from "@rivetjs/cdk/date";
import { Icon } from "@rivetjs/kit/icon";
import { createContext, untrack, useContext } from "@rivetjs/reactivity";
import { Provider } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";
import { ChevronRight } from "lucide";

import type { CalendarYearPickerVariants } from "../../../styles/src/components/calendar-year-picker/index.ts";
import { composeSlotClassName, composeTwRenderProps } from "../../utils/compose.tsx";
import type { DOMRenderProps } from "../../utils/dom.tsx";
import { dom } from "../../utils/dom.tsx";
import { splitLive } from "../../utils/live.tsx";
import { contentOf } from "./content-of.ts";
import { yearPickerSlots } from "./slots.ts";
import { useCalendarOrRangeState } from "./use-calendar-state.ts";
import { useYearPicker } from "./year-picker-context.ts";

/** What a function child of the trigger and its parts can read and do. */
export interface CalendarYearPickerTriggerRenderProps {
  /** Whether the list of years is open. Reads. */
  isOpen: boolean;
  /** The month and the year that are shown. Reads. */
  monthYear: string;
  /** Opens the list of years, or closes it. */
  toggle: () => void;
}

const TriggerContext = createContext<CalendarYearPickerTriggerRenderProps | null>(null);

/** Gives a part what the trigger around it knows, and says so when there is none. */
function useTrigger(): CalendarYearPickerTriggerRenderProps {
  const context = useContext(TriggerContext);
  if (!context) {
    throw new Error(
      "CalendarYearPicker trigger components must be used within <CalendarYearPicker.Trigger>.",
    );
  }
  return context;
}

/** Props of the title that opens the list of years. */
export interface CalendarYearPickerTriggerProps
  extends Omit<ButtonPrimitiveProps, "children">, CalendarYearPickerVariants {
  /** The title and its arrow, or a function that gets their state. */
  children: Content | ((values: CalendarYearPickerTriggerRenderProps) => Content);
}

/** The title of a calendar as a button. It opens the list of years, and closes it again. */
export const CalendarYearPickerTrigger = (props: CalendarYearPickerTriggerProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "onKeyDown", "onPress"]);
  const { isOpen, setIsYearPickerOpen } = useYearPicker();
  const state = useCalendarOrRangeState();
  /** The month and the year that are shown. */
  const monthYear = (): string => calendarHeadingProps({}, state);
  /** Opens the list of years, or closes it. */
  const toggle = (): void => setIsYearPickerOpen(!untrack(isOpen));
  const values: CalendarYearPickerTriggerRenderProps = {
    get isOpen() {
      return isOpen();
    },
    get monthYear() {
      return monthYear();
    },
    toggle,
  };
  const cls = composeTwRenderProps(local.class as never, yearPickerSlots().trigger());
  /** The button, in a function: JSX makes its elements at once, and its parts need the provider around them. */
  const content = () => (
    <ButtonPrimitive
      aria-expanded={() => isOpen()}
      aria-label={() => `${monthYear()}, year selector`}
      class={cls as never}
      data-open={(() => (isOpen() ? "true" : undefined)) as never}
      data-slot="calendar-year-picker-trigger"
      slot={null}
      onKeyDown={(event) => {
        local.onKeyDown?.(event);
        if (event.defaultPrevented) return;
        // A cdk button keeps every key it has a handler for: Escape has to reach the popover around the calendar.
        if (event.key !== "Escape" || !untrack(isOpen)) return event.continuePropagation();
        event.preventDefault();
        setIsYearPickerOpen(false);
      }}
      onPress={(event) => {
        local.onPress?.(event);
        toggle();
      }}
      {...(rest as object)}
    >
      {contentOf(local.children, values)}
    </ButtonPrimitive>
  );
  return (
    <Provider token={TriggerContext} value={values}>
      {content()}
    </Provider>
  );
};

/** Props of the words in the title. */
export interface CalendarYearPickerTriggerHeadingProps<E extends keyof JSX.IntrinsicElements = "span">
  extends DOMRenderProps<E, undefined>, CalendarYearPickerVariants {
  /** An offset from the beginning of the visible date range (multi-month calendars). */
  offset?: DateDuration;
  /** The format of the heading. */
  format?: CalendarHeadingFormatOptions | "months";
  /** Words of yours, or a function that gets the state of the title. @default month and year */
  children?: Content | ((values: CalendarYearPickerTriggerRenderProps) => Content);
  /** Added to our classes, and wins over them. */
  class?: string;
}

/** The props of the words as the element takes them. */
type HeadingElementProps = CalendarYearPickerTriggerHeadingProps &
  Omit<JSX.IntrinsicElements["span"], "children" | "class">;

/** The month and the year in the title. */
export const CalendarYearPickerTriggerHeading = <E extends keyof JSX.IntrinsicElements = "span">(
  // The second type is for a function child: the children of the element itself allow none with a parameter.
  props: (CalendarYearPickerTriggerHeadingProps<E> & JSX.IntrinsicElements[E]) | HeadingElementProps,
): JSX.Element => {
  const [local, rest] = splitLive(props as HeadingElementProps, ["children", "class", "format", "offset"]);
  const values = useTrigger();
  const state = useCalendarOrRangeState();
  /** The words we write when the app gives none. */
  const heading = (): string =>
    calendarHeadingProps({ format: local.format ?? "months", offset: local.offset }, state);
  return (
    <dom.span
      class={composeSlotClassName(yearPickerSlots().triggerHeading, local.class)}
      data-slot="calendar-year-picker-trigger-heading"
      {...(rest as object)}
    >
      {local.children === undefined ? heading : contentOf(local.children, values)}
    </dom.span>
  );
};

/** Props of the arrow in the title. */
export interface CalendarYearPickerTriggerIndicatorProps<E extends keyof JSX.IntrinsicElements = "span">
  extends DOMRenderProps<E, undefined>, CalendarYearPickerVariants {
  /** An icon of yours, or a function that gets the state of the title. @default an arrow */
  children?: Content | ((values: CalendarYearPickerTriggerRenderProps) => Content);
  /** Added to our classes, and wins over them. */
  class?: string;
}

/** The props of the arrow as the element takes them. */
type IndicatorElementProps = CalendarYearPickerTriggerIndicatorProps &
  Omit<JSX.IntrinsicElements["span"], "children" | "class">;

/** The arrow in the title. It turns while the list of years is open. */
export const CalendarYearPickerTriggerIndicator = <E extends keyof JSX.IntrinsicElements = "span">(
  // The second type is for a function child: the children of the element itself allow none with a parameter.
  props: (CalendarYearPickerTriggerIndicatorProps<E> & JSX.IntrinsicElements[E]) | IndicatorElementProps,
): JSX.Element => {
  const [local, rest] = splitLive(props as IndicatorElementProps, ["children", "class"]);
  const values = useTrigger();
  return (
    <dom.span
      aria-hidden="true"
      class={composeSlotClassName(yearPickerSlots().triggerIndicator, local.class)}
      data-slot="calendar-year-picker-trigger-indicator"
      {...(rest as object)}
    >
      {local.children === undefined ? (
        <Icon icon={ChevronRight} height="1em" width="1em" />
      ) : (
        contentOf(local.children, values)
      )}
    </dom.span>
  );
};
