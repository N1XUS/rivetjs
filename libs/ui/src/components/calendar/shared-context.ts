// Ported from HeroUI v3.2.6 packages/react/src/components/calendar/calendar.tsx (Apache-2.0, © 2025 NextUI Inc.; modified).
import { createContext } from "@rivetjs/reactivity";

import type { DayView } from "./day-view.tsx";

/** The class of one part, as `tv` hands it out. */
type SlotClass = (args?: { class?: string }) => string;

/** The parts that `Calendar` and `RangeCalendar` both have. */
type CalendarPart =
  | "cell"
  | "cellIndicator"
  | "grid"
  | "gridBody"
  | "gridHeader"
  | "header"
  | "headerCell"
  | "heading"
  | "navButton"
  | "navButtonIcon";

/** What a calendar shares with its parts. Empty for parts that stand outside of one. */
export interface SharedCalendar {
  /** Set by a calendar that shows a number of days instead of months or weeks. */
  dayView?: DayView;
  /** The classes of the parts. Without them a part has only those of the app. */
  slots?: () => Record<CalendarPart, SlotClass>;
}

/** Connects a calendar with its parts. Plain data, nothing in it changes. */
export const SharedCalendarContext = createContext<SharedCalendar>({});
