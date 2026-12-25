// What the root of Calendar and RangeCalendar keeps for the parts of `./calendar-view.tsx`.
import { calendarViews } from "@rivetjs/cdk/calendar/views";
import type { CalendarView, CalendarViews } from "@rivetjs/cdk/calendar/views";
import type { DateDuration } from "@rivetjs/cdk/date";
import { controllable, setControlledValue } from "@rivetjs/cdk/interactions";
import { computed, signal } from "@rivetjs/reactivity";
import type { Signal } from "@rivetjs/reactivity";

import { accessorIfLive } from "../../utils/live.tsx";

interface CalendarViewProps {
  /** What the calendar shows: its days, the months of a year, or years (a value, or a Signal: two-way). Needs `MonthGrid` / `YearGrid`. */
  view?: CalendarView | Signal<CalendarView>;
  /** @default "days" */
  defaultView?: CalendarView;
  onViewChange?: (view: CalendarView) => void;
}

interface CalendarExpandProps {
  /** Whether the whole month is shown, or the week of the focused day (a value, or a Signal: two-way). `Calendar.ExpandTrigger` changes it. */
  isExpanded?: boolean | Signal<boolean>;
  /** Gives the calendar a week that opens to its month. @default true */
  defaultExpanded?: boolean;
  onExpandedChange?: (isExpanded: boolean) => void;
}

/** A calendar that opens from a week to its month. */
interface CalendarExpansion {
  /** Reads. */
  isExpanded: () => boolean;
  setExpanded: (isExpanded: boolean) => void;
  /** The month is in the page, although the calendar is closed: it is on its way. */
  isHeld: Signal<boolean>;
  /** What is in the page. Reads. */
  visibleDuration: () => DateDuration;
}

const WEEK: DateDuration = { weeks: 1 };

const viewsOf = (props: CalendarViewProps): CalendarViews => {
  const view = controllable<CalendarView>(accessorIfLive(props, "view") as never, props.defaultView ?? "days", props.onViewChange);
  return calendarViews(
    () => view.value(),
    (next) => setControlledValue(view, next),
  );
};

/** Only for a calendar that was given one of the three props: the others keep the duration they were made with. */
const expansionOf = (props: CalendarExpandProps, whole: DateDuration | undefined): CalendarExpansion | undefined => {
  if (props.isExpanded === undefined && props.defaultExpanded === undefined && !props.onExpandedChange) return undefined;
  const expanded = controllable<boolean>(accessorIfLive(props, "isExpanded") as never, props.defaultExpanded ?? true, props.onExpandedChange);
  const isHeld = signal(false);
  const duration = whole ?? { months: 1 };
  return {
    isExpanded: () => expanded.value(),
    setExpanded: (next) => setControlledValue(expanded, next),
    isHeld,
    visibleDuration: computed(() => (expanded.value() || isHeld() ? duration : WEEK)),
  };
};

export { expansionOf, viewsOf };
export type { CalendarExpandProps, CalendarExpansion, CalendarViewProps };
