// Ported from HeroUI v3.2.6 packages/react/src/components/range-calendar/range-calendar.tsx (Apache-2.0, © 2025 NextUI Inc.; modified).
import { createContext } from "@rivetjs/reactivity";

import { rangeCalendarVariants } from "../../../styles/src/components/range-calendar/index.ts";
import type { DayView } from "../calendar/day-view.tsx";

/** What a `RangeCalendar` shares with its parts. Empty for parts that stand outside of one. */
export interface RangeCalendarContextValue {
  /** Set by a calendar that shows a number of days instead of months or weeks. */
  dayView?: DayView;
  /** Set inside a `RangeCalendar`: the parts take our classes there. */
  inRangeCalendar?: boolean;
}

/** Connects the root with its parts. Plain data, nothing in it changes. */
export const RangeCalendarContext = createContext<RangeCalendarContextValue>({});

/** The functions that give the class of each part. */
type RangeCalendarSlots = ReturnType<typeof rangeCalendarVariants>;

let slots: RangeCalendarSlots | undefined;

/** The classes of all parts, made when the first calendar needs them. */
export const rangeCalendarSlots = (): RangeCalendarSlots => (slots ??= rangeCalendarVariants());

/** The classes for a part, `undefined` outside of a `RangeCalendar`: there it has only those of the app. */
export const slotsOf = (context: RangeCalendarContextValue): RangeCalendarSlots | undefined =>
  context.inRangeCalendar ? rangeCalendarSlots() : undefined;
