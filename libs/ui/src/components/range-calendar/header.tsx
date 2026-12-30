// Ported from HeroUI v3.2.6 packages/react/src/components/range-calendar/range-calendar.tsx (Apache-2.0, © 2025 NextUI Inc.; modified).
import type { CalendarHeadingProps as CalendarHeadingPrimitiveProps } from "@rivetjs/cdk/calendar";
import type { JSX } from "@rivetjs/runtime/jsx-runtime";

import { calendarHeader, calendarHeading, calendarNavButton } from "../calendar/shared-header.tsx";
import type { SharedHeaderProps, SharedNavButtonProps } from "../calendar/shared-header.tsx";

/** Props of the row over the days. */
export interface RangeCalendarHeaderProps<
  E extends keyof JSX.IntrinsicElements = "header",
> extends SharedHeaderProps<E> {}

/** The row over the days, with the title and the buttons that turn the page. */
export const RangeCalendarHeader = calendarHeader("range-calendar-header");

/** Props of the title over the days. */
export interface RangeCalendarHeadingProps extends CalendarHeadingPrimitiveProps {}

/** The month and the year that are shown. */
export const RangeCalendarHeading: (props: RangeCalendarHeadingProps) => JSX.Element =
  calendarHeading("range-calendar-heading");

/** Props of the buttons that turn the page. */
export interface RangeCalendarNavButtonProps extends SharedNavButtonProps {}

/** Goes to the page before or after. An arrow stands in it unless you give your own icon. */
export const RangeCalendarNavButton: (props: RangeCalendarNavButtonProps) => JSX.Element =
  calendarNavButton("range-calendar-nav-button");
