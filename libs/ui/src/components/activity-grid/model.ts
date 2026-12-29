import { CalendarDate, getDayOfWeek } from "@rivetjs/cdk/date";
import { cachedIntl } from "@rivetjs/cdk/i18n/intl-cache";

import type { ActivityGridDay, ActivityGridDaysProps } from "./types.ts";

const DAY = 86_400_000;
const DAYS_BEFORE_LAST = 364;
/** Two names of months need this many columns between them. */
const MONTH_COLUMNS = 3;

/** One square of the grid, with its name already written. */
export interface GridCell {
  /** The day itself, as `YYYY-MM-DD`. */
  key: string;
  /** Name of the day for the tooltip and screen readers. */
  label: string;
  /** Strength of the square, from 0 to 4. */
  level: number;
}

/** One weekday with its squares, one per week. */
export interface GridRow {
  /** Place of the row, from 0 at the top. */
  key: number;
  /** Short name of the weekday, in the language of the grid. */
  name: string;
  /** The range starts after this weekday: the first column has no square here. */
  hasGap: boolean;
  /** The squares of this weekday, oldest first. */
  cells: GridCell[];
}

/** The name of a month above the columns. */
export interface GridMonth {
  /** The month itself, as `YYYY-MM`. */
  key: string;
  /** Short name of the month, in the language of the grid. */
  name: string;
  /** Column that the name stands above, from 1. */
  column: number;
}

/** All that the grid draws, worked out from the props. */
export interface GridModel {
  /** Number of columns, one per week. */
  weeks: number;
  /** Key of the first day, empty without any. */
  first: string;
  /** Key of the last day, empty without any. */
  last: string;
  /** Names above the columns, from left to right. */
  months: GridMonth[];
  /** Seven rows, the first day of the week on top. */
  rows: GridRow[];
}

/** The days a grid shows, as day numbers counted from 1970-01-01. */
interface DayRange {
  /** First day that has a square. */
  from: number;
  /** Last day that has a square. */
  to: number;
  /** Top of the first column, which may lie before the first day. */
  start: number;
  /** Number of columns that the days need. */
  weeks: number;
}

/** Works out squares, levels and names of all days. Days are counted in UTC, so no time zone moves one. */
export function modelOf(props: ActivityGridDaysProps, locale: string): GridModel {
  const counts = countPerDay(props.data);
  const to = props.to ? dayOf(props.to) : latestOf(counts);
  const from = props.from ? dayOf(props.from) : to - DAYS_BEFORE_LAST;
  const hasDays = Number.isFinite(to) && Number.isFinite(from) && from <= to;
  if (!hasDays) return { weeks: 0, first: "", last: "", months: [], rows: [] };

  // 1970-01-01 was a Thursday.
  const start = from - ((((from + 4 - weekStartOf(locale)) % 7) + 7) % 7);
  const range: DayRange = { from, to, start, weeks: Math.floor((to - start) / 7) + 1 };
  return {
    weeks: range.weeks,
    first: isoOf(from),
    last: isoOf(to),
    months: monthsOf(range, locale),
    rows: rowsOf(props, locale, range, counts),
  };
}

/** Adds up the entries of `data` by day number. */
function countPerDay(data: readonly ActivityGridDay[]): Map<number, number> {
  const counts = new Map<number, number>();
  for (const { date, count } of data) {
    const day = dayOf(date);
    counts.set(day, (counts.get(day) ?? 0) + count);
  }
  return counts;
}

/** Finds the last day with an entry; nothing finite without any. */
function latestOf(counts: Map<number, number>): number {
  let latest = -Infinity;
  for (const day of counts.keys()) latest = Math.max(latest, day);
  return latest;
}

/** Draws up the seven rows with the name and level of every day. */
function rowsOf(
  { thresholds, dayLabel }: ActivityGridDaysProps,
  locale: string,
  range: DayRange,
  counts: Map<number, number>,
): GridRow[] {
  const dates = dateFormat(locale, { dateStyle: "medium" });
  const weekdays = dateFormat(locale, { weekday: "short" });
  const numbers = cachedIntl(Intl.NumberFormat, locale, {});
  const limits = thresholds ?? quartilesOf(counts, range);
  /** Puts one day into words and gives it a level. */
  const cellOf = (day: number): GridCell => {
    const key = isoOf(day);
    const count = counts.get(day) ?? 0;
    const date = dates.format(day * DAY);
    return {
      key,
      label: dayLabel ? dayLabel(count, date, key) : `${date}: ${numbers.format(count)}`,
      level: count <= 0 ? 0 : 1 + limits.filter((limit) => count >= limit).length,
    };
  };
  return Array.from({ length: 7 }, (_, row) => {
    const top = range.start + row;
    const hasGap = top < range.from;
    const cells: GridCell[] = [];
    for (let day = hasGap ? top + 7 : top; day <= range.to; day += 7) cells.push(cellOf(day));
    return { key: row, name: weekdays.format(top * DAY), hasGap, cells };
  });
}

/** Works out the smallest counts of levels 2 to 4, so that each level has about as many days. */
function quartilesOf(counts: Map<number, number>, { from, to }: DayRange): number[] {
  const active = [...counts]
    .flatMap(([day, count]) => (day >= from && day <= to && count > 0 ? [count] : []))
    .sort((a, b) => a - b);
  return [0.25, 0.5, 0.75].map((share) => (active[Math.ceil(active.length * share) - 1] ?? 1) + 1);
}

/** Names each month above the column that holds its first day; the first column names the month it starts in. */
function monthsOf({ from, to, start, weeks }: DayRange, locale: string): GridMonth[] {
  const names = dateFormat(locale, { month: "short" });
  const months: GridMonth[] = [];
  for (let column = 0; column < weeks; column++) {
    const firstDay = Math.max(from, start + column * 7);
    const lastDay = Math.min(to, start + column * 7 + 6);
    const monthStart = lastDay - new Date(lastDay * DAY).getUTCDate() + 1;
    if (column > 0 && monthStart < firstDay) continue;
    const previous = months.at(-1);
    // A month that shows a few days only gives way to the next one.
    if (previous && column + 1 - previous.column < MONTH_COLUMNS) months.pop();
    months.push({
      key: isoOf(lastDay).slice(0, 7),
      name: names.format(lastDay * DAY),
      column: column + 1,
    });
  }
  return months;
}

/** Turns `YYYY-MM-DD` into a day number, counted from 1970-01-01. */
const dayOf = (date: string): number => Math.floor(Date.parse(`${date.slice(0, 10)}T00:00:00Z`) / DAY);

/** Turns a day number back into `YYYY-MM-DD`. */
const isoOf = (day: number): string => new Date(day * DAY).toISOString().slice(0, 10);

/** Finds the first day of the week in a language, 0 for Sunday. */
const weekStartOf = (locale: string): number => (7 - getDayOfWeek(new CalendarDate(2024, 1, 7), locale)) % 7;

/** Gets a shared date format that counts days in UTC, as the grid does. */
const dateFormat = (locale: string, options: Intl.DateTimeFormatOptions): Intl.DateTimeFormat =>
  cachedIntl(Intl.DateTimeFormat, locale, { ...options, timeZone: "UTC" });
