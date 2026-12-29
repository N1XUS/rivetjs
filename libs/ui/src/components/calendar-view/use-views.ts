import { calendarViews } from "@rivetjs/cdk/calendar/views";
import type { CalendarView, CalendarViews } from "@rivetjs/cdk/calendar/views";
import type { DateDuration } from "@rivetjs/cdk/date";
import { controllable, setControlledValue } from "@rivetjs/cdk/interactions";
import { computed, signal } from "@rivetjs/reactivity";
import type { Signal } from "@rivetjs/reactivity";

import { accessorIfLive } from "../../utils/live.tsx";

/** The props of a calendar that decide whether it shows days, months or years. */
export interface CalendarViewProps {
  /** What the calendar shows: its days, the months of a year, or years (a value, or a Signal: two-way). Needs `MonthGrid` / `YearGrid`. */
  view?: CalendarView | Signal<CalendarView>;
  /** What the calendar shows at first, when it holds that itself. @default "days" */
  defaultView?: CalendarView;
  /** Called when the calendar goes to its days, months or years. */
  onViewChange?: (view: CalendarView) => void;
}

/** Creates what a calendar shows, held by the app when it passes `view`. */
export const viewsOf = (props: CalendarViewProps): CalendarViews => {
  const view = controllable<CalendarView>(
    accessorIfLive(props, "view") as never,
    props.defaultView ?? "days",
    props.onViewChange,
  );
  return calendarViews(
    () => view.value(),
    (next) => setControlledValue(view, next),
  );
};

/** The props of a calendar that opens from a week to its month. */
export interface CalendarExpandProps {
  /** Whether the whole month is shown, or the week of the focused day (a value, or a Signal: two-way). `Calendar.ExpandTrigger` changes it. */
  isExpanded?: boolean | Signal<boolean>;
  /** Gives the calendar a week that opens to its month. @default true */
  defaultExpanded?: boolean;
  /** Called when the week opens to its month or closes again. */
  onExpandedChange?: (isExpanded: boolean) => void;
}

/** A calendar that opens from a week to its month. */
export interface CalendarExpansion {
  /** Whether the whole month is shown. Reads. */
  isExpanded: () => boolean;
  /** Opens the week to its month, or closes it again. */
  setExpanded: (isExpanded: boolean) => void;
  /** The month is in the page, although the calendar is closed: it is on its way. */
  isHeld: Signal<boolean>;
  /** What is in the page. Reads. */
  visibleDuration: () => DateDuration;
}

const WEEK: DateDuration = { weeks: 1 };

/** Only for a calendar that was given one of the three props: the others keep the duration they were made with. */
export const expansionOf = (
  props: CalendarExpandProps,
  whole: DateDuration | undefined,
): CalendarExpansion | undefined => {
  const isAsked =
    props.isExpanded !== undefined || props.defaultExpanded !== undefined || !!props.onExpandedChange;
  if (!isAsked) return undefined;
  const expanded = controllable<boolean>(
    accessorIfLive(props, "isExpanded") as never,
    props.defaultExpanded ?? true,
    props.onExpandedChange,
  );
  const isHeld = signal(false);
  const duration = whole ?? { months: 1 };
  const expansion: CalendarExpansion = {
    isExpanded: () => expanded.value(),
    setExpanded: (next) => setControlledValue(expanded, next),
    isHeld,
    visibleDuration: computed(() => (expanded.value() || isHeld() ? duration : WEEK)),
  };
  return expansion;
};
