// Ported from HeroUI v3.2.6 packages/react/src/components/calendar-year-picker/calendar-year-picker.tsx (Apache-2.0, © 2025 NextUI Inc.; modified).
import { calendarYearPickerProps } from "@rivetjs/cdk/calendar/behaviour";
import { focusedDate, maxValueOf, minValueOf } from "@rivetjs/cdk/state/calendar";
import type { AnyCalendarState } from "@rivetjs/cdk/state/calendar";
import { computed, untrack } from "@rivetjs/reactivity";

import { getYearRange } from "../../utils/calendar.ts";

/** Years in the list of a calendar without bounds. */
const USUAL_COUNT = 20;

/** The props that decide which years there are and how they are written. */
export interface YearsProps {
  /** The format of the year. */
  format?: {
    /** All digits of the year, or the last two. */
    year?: "numeric" | "2-digit";
    /** Adds the era in this length, such as AD. */
    era?: "long" | "short" | "narrow";
  };
  /** The number of years to display. */
  visibleYears?: number;
}

/** The years somebody can choose from. */
export interface Years {
  /** All of them, from the first to the last. Reads. */
  list: () => number[];
  /** The year the calendar is in. Reads. */
  focused: () => number;
  /** The word "year" in the language of the calendar. Reads. */
  label: () => string;
  /** Writes a year the way the locale does. Reads. */
  format: (year: number) => string;
  /** The place of a year in the picker of the cdk, `undefined` for a year that is not in the list. Reads nothing. */
  idOf: (year: number) => number | undefined;
  /** Takes the calendar to the year with this id. */
  goTo: (id: number) => void;
}

/** Works out the years of a calendar: those between its bounds, or as many as the app wants to show. */
export function createYears(state: AnyCalendarState, props: YearsProps): Years {
  /** How many years there are when the app does not say. */
  const countInBounds = (): number => {
    const first = minValueOf(state);
    const last = maxValueOf(state);
    return first && last ? getYearRange(first, last).length : USUAL_COUNT;
  };
  const picker = computed(() =>
    calendarYearPickerProps(
      { format: props.format, visibleYears: props.visibleYears ?? countInBounds() },
      state,
    ),
  );
  /** The years as the cdk gives them, with id and words. */
  const items = () => picker().items();
  const list = computed(() => items().map((item) => item.date.year));
  const byYear = computed(() => new Map(items().map((item) => [item.date.year, item])));
  const focused = computed(() => items()[picker().value()]?.date.year ?? focusedDate(state).year);
  const years: Years = {
    list,
    focused,
    label: () => picker()["aria-label"],
    format: (year) => byYear().get(year)?.formatted ?? String(year),
    idOf: (year) => untrack(byYear).get(year)?.id,
    goTo: (id) => untrack(picker).onChange(id),
  };
  return years;
}
