// Ported from HeroUI v3.2.6 packages/react/src/components/range-calendar/range-calendar.tsx (Apache-2.0, © 2025 NextUI Inc.; modified).
import { RangeCalendar as RangeCalendarPrimitive } from "@rivetjs/cdk/calendar";
import type {
  RangeCalendarProps as RangeCalendarPrimitiveProps,
  RangeCalendarRenderProps,
} from "@rivetjs/cdk/calendar";
import type { DateValue } from "@rivetjs/cdk/date";
import { useLocale } from "@rivetjs/cdk/i18n";
import { Provider, ref } from "@rivetjs/runtime/dom";
import type { JSX } from "@rivetjs/runtime/jsx-runtime";

import type { RangeCalendarVariants } from "../../../styles/src/components/range-calendar/index.ts";
import { cx } from "../../../styles/src/utils/tv.ts";
import { composeTwRenderProps } from "../../utils/compose.tsx";
import { dateProps } from "../../utils/date-value.ts";
import { hasLiveProp, liveClass, splitLive } from "../../utils/live.tsx";
import { boundsOf, DATE_KEYS, motionOptions } from "../calendar/shared-root.ts";
import type { SharedRootProps } from "../calendar/shared-root.ts";
import { viewsOf } from "../calendar-view/use-views.ts";
import { YearPickerContext } from "../calendar-year-picker/year-picker-context.ts";
import { createYearPicker } from "../calendar-year-picker/year-picker-state.ts";
import { rangeCalendarSlots } from "./context.ts";
import { SharedCalendarContext } from "../calendar/shared-context.ts";
import type { SharedCalendar } from "../calendar/shared-context.ts";
import { moveRange } from "./range-calendar-motion.ts";

/** Props of the calendar: the range, what is shown of it, and how it moves. */
export interface RangeCalendarRootProps<T extends DateValue = DateValue>
  extends
    Omit<RangeCalendarPrimitiveProps<T>, "firstDayOfWeek" | "motion" | "views" | "visibleDuration">,
    RangeCalendarVariants,
    SharedRootProps {
  /**
   * Months slide, the title turns, the band of the range runs to its new days and its ends glide. `false`: everything changes at
   * once.
   * @default true
   */
  isAnimated?: boolean;
}

/** Holds the chosen range and what is shown, and connects the parts inside to the cdk calendar. */
export function RangeCalendarRoot<T extends DateValue = DateValue>(
  props: RangeCalendarRootProps<T>,
): JSX.Element {
  const [local, rest] = splitLive(props as RangeCalendarRootProps, [
    "children",
    "class",
    "defaultFocusedValue",
    "defaultValue",
    "defaultView",
    "defaultYearPickerOpen",
    "firstDayOfWeek",
    "focusedValue",
    "isAnimated",
    "isSwipeable",
    "isYearPickerOpen",
    "maxValue",
    "minValue",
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
  const yearPicker = createYearPicker(local, {
    calendarGridSlot: "range-calendar-grid",
    calendarRef: () => calendarRef(),
    views,
    isAnimated,
  });
  const days = visibleDuration?.days;
  const context: SharedCalendar = {
    dayView: days == null ? undefined : { days, firstDayOfWeek },
    slots: rangeCalendarSlots,
  };
  const motion = moveRange(motionOptions(local, isAnimated, "[data-slot=range-calendar-heading]"));
  /** Our classes and the one of the app, which may depend on the state of the calendar. */
  const classOf = () =>
    composeTwRenderProps(
      local.class as never,
      cx(
        rangeCalendarSlots().base(),
        visibleDuration?.weeks != null && "range-calendar--week-view",
        days != null && "range-calendar--day-view",
      ),
    );
  const cls = liveClass<RangeCalendarRenderProps>(hasLiveProp(local, ["class"]), classOf);
  /** The calendar, in a function: JSX makes its elements at once, and the parts need both providers around them. */
  const content = () => (
    <RangeCalendarPrimitive
      ref={calendarRef}
      data-slot="range-calendar"
      data-year-picker-open={yearPicker.isOpen() ? "" : undefined}
      data-calendar-motion={isAnimated() ? "range" : undefined}
      data-view={views.view() === "days" ? undefined : views.view()}
      motion={motion}
      views={views}
      firstDayOfWeek={firstDayOfWeek}
      maxValue={maxValue}
      minValue={minValue}
      visibleDuration={visibleDuration}
      {...(rest as object)}
      {...dateProps(local, DATE_KEYS)}
      class={cls as never}
    >
      {local.children as never}
    </RangeCalendarPrimitive>
  );
  return (
    <Provider token={YearPickerContext} value={yearPicker}>
      <Provider token={SharedCalendarContext} value={context}>
        {content()}
      </Provider>
    </Provider>
  );
}
