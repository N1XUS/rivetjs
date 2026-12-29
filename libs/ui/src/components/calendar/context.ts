// Ported from HeroUI v3.2.6 packages/react/src/components/calendar/calendar.tsx (Apache-2.0, © 2025 NextUI Inc.; modified).
import { createContext } from "@rivetjs/reactivity";

import { calendarVariants } from "../../../styles/src/components/calendar/index.ts";
import type { DayView } from "./day-view.tsx";

/** What a `Calendar` shares with its parts. Empty for parts that stand outside of one. */
export interface CalendarContextValue {
  /** Set by a calendar that shows a number of days instead of months or weeks. */
  dayView?: DayView;
  /** Set inside a `Calendar`: the parts take our classes there. */
  inCalendar?: boolean;
}

/** Connects the root with its parts. Plain data, nothing in it changes. */
export const CalendarContext = createContext<CalendarContextValue>({});

/** The functions that give the class of each part. */
type CalendarSlots = ReturnType<typeof calendarVariants>;

let slots: CalendarSlots | undefined;

/** The classes of all parts, made when the first calendar needs them. */
export const calendarSlots = (): CalendarSlots => (slots ??= calendarVariants());

/** The classes for a part, `undefined` outside of a `Calendar`: there it has only those of the app. */
export const slotsOf = (context: CalendarContextValue): CalendarSlots | undefined =>
  context.inCalendar ? calendarSlots() : undefined;
