// Ported from HeroUI v3.2.6 packages/react/src/components/calendar/calendar.tsx (Apache-2.0, © 2025 NextUI Inc.; modified).
import { Calendar as CalendarPrimitive } from "@rivetjs/cdk/calendar";
import type {
  CalendarProps as CalendarPrimitiveProps,
  CalendarRenderProps,
  CalendarSelectionMode,
} from "@rivetjs/cdk/calendar";
import type { DateValue } from "@rivetjs/cdk/date";
import { useLocale } from "@rivetjs/cdk/i18n";
import { Provider, ref } from "@rivetjs/runtime/dom";
import type { JSX } from "@rivetjs/runtime/jsx-runtime";

import type { CalendarVariants } from "../../../styles/src/components/calendar/index.ts";
import { cx } from "../../../styles/src/utils/tv.ts";
import { composeTwRenderProps } from "../../utils/compose.tsx";
import { dateProps } from "../../utils/date-value.ts";
import { hasLiveProp, liveClass, splitLive } from "../../utils/live.tsx";
import { expansionOf, viewsOf } from "../calendar-view/use-views.ts";
import type { CalendarExpandProps } from "../calendar-view/use-views.ts";
import { YearPickerContext } from "../calendar-year-picker/year-picker-context.ts";
import { createYearPicker } from "../calendar-year-picker/year-picker-state.ts";
import { moveMonths } from "./calendar-motion.ts";
import { calendarSlots } from "./context.ts";
import { SharedCalendarContext } from "./shared-context.ts";
import type { SharedCalendar } from "./shared-context.ts";
import { boundsOf, DATE_KEYS, motionOptions } from "./shared-root.ts";
import type { SharedRootProps } from "./shared-root.ts";

/** Props of the calendar: the dates, what is shown of them, and how it moves. */
export interface CalendarRootProps<
  T extends DateValue = DateValue,
  M extends CalendarSelectionMode = "single",
>
  extends
    Omit<CalendarPrimitiveProps<T, M>, "firstDayOfWeek" | "motion" | "views" | "visibleDuration">,
    CalendarVariants,
    SharedRootProps,
    CalendarExpandProps {
  /**
   * Months slide, the title turns and the mark of the chosen day glides to the next one. `false`: everything changes at once.
   * @default true
   */
  isAnimated?: boolean;
}

/** Holds the chosen day and what is shown, and connects the parts inside to the cdk calendar. */
export function CalendarRoot<T extends DateValue = DateValue, M extends CalendarSelectionMode = "single">(
  props: CalendarRootProps<T, M>,
): JSX.Element {
  const [local, rest] = splitLive(props as CalendarRootProps, [
    "children",
    "class",
    "defaultFocusedValue",
    "defaultExpanded",
    "defaultValue",
    "defaultView",
    "defaultYearPickerOpen",
    "firstDayOfWeek",
    "focusedValue",
    "isAnimated",
    "isExpanded",
    "isSwipeable",
    "isYearPickerOpen",
    "maxValue",
    "minValue",
    "onExpandedChange",
    "onViewChange",
    "onYearPickerOpenChange",
    "value",
    "view",
    "visibleDuration",
  ]);
  const { firstDayOfWeek, visibleDuration } = local;
  const { minValue, maxValue } = boundsOf(local, useLocale().locale);
  const calendarRef = ref<HTMLDivElement>();
  /** Whether the calendar moves. Read when something changes, so an app can switch it. */
  const isAnimated = (): boolean => local.isAnimated !== false;
  const views = viewsOf(local);
  const expansion = expansionOf(local, visibleDuration);
  const yearPicker = createYearPicker(local, {
    calendarGridSlot: "calendar-grid",
    calendarRef: () => calendarRef(),
    views,
    expansion,
    isAnimated,
  });
  const days = visibleDuration?.days;
  const context: SharedCalendar = {
    dayView: days == null ? undefined : { days, firstDayOfWeek },
    slots: calendarSlots,
  };
  const motion = moveMonths(motionOptions(local, isAnimated, "[data-slot=calendar-heading]"));
  /** Our classes and the one of the app, which may depend on the state of the calendar. */
  const classOf = () =>
    composeTwRenderProps(
      local.class as never,
      cx(
        calendarSlots().base(),
        visibleDuration?.weeks != null && "calendar--week-view",
        days != null && "calendar--day-view",
      ),
    );
  const cls = liveClass<CalendarRenderProps>(hasLiveProp(local, ["class"]), classOf);
  /** The calendar, in a function: JSX makes its elements at once, and the parts need both providers around them. */
  const content = () => (
    <CalendarPrimitive
      ref={calendarRef}
      data-slot="calendar"
      data-year-picker-open={yearPicker.isOpen() ? "" : undefined}
      data-calendar-motion={isAnimated() ? "" : undefined}
      data-view={views.view() === "days" ? undefined : views.view()}
      motion={motion}
      views={views}
      firstDayOfWeek={firstDayOfWeek}
      maxValue={maxValue}
      minValue={minValue}
      visibleDuration={expansion ? expansion.visibleDuration : visibleDuration}
      {...(rest as object)}
      {...dateProps(local, DATE_KEYS)}
      class={cls as never}
    >
      {local.children as never}
    </CalendarPrimitive>
  );
  return (
    <Provider token={YearPickerContext} value={yearPicker}>
      <Provider token={SharedCalendarContext} value={context}>
        {content()}
      </Provider>
    </Provider>
  );
}
