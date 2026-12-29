// Ported from HeroUI v3.2.6 packages/react/src/components/calendar/calendar.tsx (Apache-2.0, © 2025 NextUI Inc.; modified).
import type { DateInput } from "@rivetjs/cdk/calendar";
import type { CalendarMotionOptions } from "@rivetjs/cdk/calendar/motion";
import { CalendarDate, createCalendar, DateFormatter } from "@rivetjs/cdk/date";
import type { CalendarIdentifier, DateDuration } from "@rivetjs/cdk/date";

import { getGregorianYearOffset } from "../../utils/calendar.ts";
import type { DayOfWeek } from "../../utils/calendar.ts";
import { dateProp } from "../../utils/date-value.ts";
import type { CalendarViewProps } from "../calendar-view/use-views.ts";
import type { YearPickerProps } from "../calendar-year-picker/year-picker-state.ts";

/** The props that `Calendar` and `RangeCalendar` have in common, on top of those of the cdk. */
export interface SharedRootProps extends CalendarViewProps, YearPickerProps {
  /** The amount of days that will be displayed at once. This affects how pagination works. @default { months: 1 } */
  visibleDuration?: DateDuration;
  /** The day a week begins with. @default that of the locale */
  firstDayOfWeek?: DayOfWeek;
  /** Months follow a finger that moves sideways. Needs `isAnimated`. @default true */
  isSwipeable?: boolean;
}

/** The value props that reach the cdk as strings: a page can keep no date instances. */
export const DATE_KEYS = ["value", "defaultValue", "focusedValue", "defaultFocusedValue"] as const;

/** The first and the last day somebody can go to. */
interface Bounds {
  /** The first day somebody can go to. */
  minValue: DateInput;
  /** The last day somebody can go to. */
  maxValue: DateInput;
}

/** The first and the last day of a calendar without bounds: 1900 to 2099, counted in the calendar of the locale. */
function defaultBounds(locale: string): Bounds {
  const calendar = createCalendar(new DateFormatter(locale).resolvedOptions().calendar as CalendarIdentifier);
  const offset = getGregorianYearOffset(calendar.identifier);
  return {
    minValue: new CalendarDate(calendar, 1900 + offset, 1, 1),
    maxValue: new CalendarDate(calendar, 2099 + offset, 12, 31),
  };
}

/** The bounds of a calendar as strings: those of the app, and ours where it gave none. */
export function boundsOf(props: { [Key in keyof Bounds]?: DateInput | null }, locale: string): Bounds {
  const { minValue, maxValue } = props;
  if (minValue != null && maxValue != null)
    return { minValue: dateProp(minValue), maxValue: dateProp(maxValue) };
  const usual = defaultBounds(locale);
  return {
    minValue: dateProp(minValue ?? usual.minValue),
    maxValue: dateProp(maxValue ?? usual.maxValue),
  };
}

/** How the months move, for the cdk. `heading` is the title of the calendar, which turns with them. */
export function motionOptions(
  props: Pick<SharedRootProps, "isSwipeable">,
  isAnimated: () => boolean,
  heading: string,
): CalendarMotionOptions {
  const options: CalendarMotionOptions = {
    get isDisabled() {
      return !isAnimated();
    },
    get isSwipeable() {
      return props.isSwipeable !== false;
    },
    titles: `${heading}, [data-slot=calendar-year-picker-trigger-heading], [data-slot=calendar-view-title]`,
  };
  return options;
}
