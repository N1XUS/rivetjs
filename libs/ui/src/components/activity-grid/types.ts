/** One entry of `data`. Days without an entry count 0. */
export interface ActivityGridDay {
  /** Calendar day, `YYYY-MM-DD`, without a time zone. */
  date: string;
  /** How much happened on this day, in your unit. */
  count: number;
}

/** A day as it is drawn: what a `tooltip` function gets. */
export interface ActivityGridDayState extends ActivityGridDay {
  /** Strength of the square: 0 for nothing, up to 4. */
  level: number;
  /** Its name for people, from `dayLabel`. */
  label: string;
}

/** The props that say which days there are and how they look. */
export interface ActivityGridDaysProps {
  /** Counts per day, in any order. Entries of the same day are added up. */
  data: readonly ActivityGridDay[];
  /** First day with a square, `YYYY-MM-DD`. @default 52 weeks before `to` */
  from?: string;
  /** Last day with a square, `YYYY-MM-DD`. @default the last day in `data` */
  to?: string;
  /**
   * The smallest counts of levels 2, 3 and 4; any other day with a count is level 1.
   *
   * @default the quartiles of the days with a count
   */
  thresholds?: readonly [number, number, number];
  /**
   * The name of a day: its tooltip and what a screen reader says. `date` is formatted, `iso` is `YYYY-MM-DD`.
   *
   * @default "Mar 4, 2026: 3"
   */
  dayLabel?: (count: number, date: string, iso: string) => string;
  /** The day your page is about, `YYYY-MM-DD`: outlined, and the first stop of the Tab key. */
  selectedDate?: string | null;
  /** Shows the weekday names (every second one). @default false */
  showWeekdays?: boolean;
  /** Overrides the locale of the nearest `I18nProvider`: names, date format and the first day of the week. */
  locale?: string;
  /** Accessible name of the grid. @default "Activity" */
  "aria-label"?: string;
}
