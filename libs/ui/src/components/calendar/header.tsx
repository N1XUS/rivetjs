// Ported from HeroUI v3.2.6 packages/react/src/components/calendar/calendar.tsx (Apache-2.0, © 2025 NextUI Inc.; modified).
import type { CalendarHeadingProps as CalendarHeadingPrimitiveProps } from "@rivetjs/cdk/calendar";
import type { JSX } from "@rivetjs/runtime/jsx-runtime";

import { calendarHeader, calendarHeading, calendarNavButton } from "./shared-header.tsx";
import type { SharedHeaderProps, SharedNavButtonProps } from "./shared-header.tsx";

/** Props of the row over the days. */
export interface CalendarHeaderProps<
  E extends keyof JSX.IntrinsicElements = "header",
> extends SharedHeaderProps<E> {}

/** The row over the days, with the title and the buttons that turn the page. */
export const CalendarHeader = calendarHeader("calendar-header");

/** Props of the title over the days. */
export interface CalendarHeadingProps extends CalendarHeadingPrimitiveProps {}

/** The month and the year that are shown. */
export const CalendarHeading: (props: CalendarHeadingProps) => JSX.Element =
  calendarHeading("calendar-heading");

/** Props of the buttons that turn the page. */
export interface CalendarNavButtonProps extends SharedNavButtonProps {}

/** Goes to the page before or after. An arrow stands in it unless you give your own icon. */
export const CalendarNavButton: (props: CalendarNavButtonProps) => JSX.Element =
  calendarNavButton("calendar-nav-button");
