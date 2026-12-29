// Unit choice and words of a relative time. Pure: the same text on the server and in the browser for the same `now`.
import { cachedIntl } from "../i18n/intl-cache.ts";

export type RelativeTimeUnit = "second" | "minute" | "hour" | "day" | "week" | "month" | "year";

/** A moment: a `Date`, epoch milliseconds or an ISO string. */
export type Moment = Date | number | string;

export interface RelativeTimeOptions {
  /** Below one of this unit the text is "now". @default "second" */
  smallestUnit?: "second" | "minute";
  /**
   * IANA time zone of the reader. With it days are calendar days, so "yesterday" and "tomorrow" are used and always true.
   * Without it a day is 24 hours and the text is "1 day ago".
   */
  timeZone?: string;
}

export interface RelativeTimeFormatOptions extends RelativeTimeOptions {
  /** @default "en-US" */
  locale?: string;
  /** "3 minutes ago", "3 min. ago" or the shortest the language has. @default "long" */
  format?: "long" | "short" | "narrow";
}

export interface RelativeTimeValue {
  /** Whole units, negative in the past. */
  readonly value: number;
  readonly unit: RelativeTimeUnit;
  /** Milliseconds until another value or unit is due. */
  readonly changesIn: number;
}

const SECOND = 1000;
const MINUTE = 60 * SECOND;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;
const UNITS: readonly (readonly [RelativeTimeUnit, number])[] = [
  ["second", SECOND],
  ["minute", MINUTE],
  ["hour", HOUR],
  ["day", DAY],
  ["week", 7 * DAY],
  ["month", 30.436875 * DAY],
  ["year", 365.2425 * DAY],
];

export const timeOf = (moment: Moment): number => (typeof moment === "object" ? moment.getTime() : typeof moment === "number" ? moment : Date.parse(moment));

/** Calendar day (days since 1970-01-01) and time of day in ms, on the reader's clock. */
function localDay(time: number, timeZone: string): [day: number, passed: number] {
  const parts: Record<string, number> = {};
  const format = cachedIntl(Intl.DateTimeFormat, "en-US-u-ca-gregory-nu-latn", {
    timeZone,
    hourCycle: "h23",
    year: "numeric",
    month: "numeric",
    day: "numeric",
    hour: "numeric",
    minute: "numeric",
    second: "numeric",
  });
  for (const { type, value } of format.formatToParts(time)) parts[type] = Number(value);
  return [Date.UTC(parts.year!, parts.month! - 1, parts.day!) / DAY, parts.hour! * HOUR + parts.minute! * MINUTE + parts.second! * SECOND];
}

/** Picks the unit for the time between `date` and `now`, and says when that answer stops being right. */
export function relativeTimeOf(date: Moment, now: Moment, options: RelativeTimeOptions = {}): RelativeTimeValue {
  const time = timeOf(date);
  const current = timeOf(now);
  const passed = current - time;
  const distance = Math.abs(passed);
  const isPast = passed >= 0;
  let at = UNITS.length - 1;
  while (at > 0 && distance < UNITS[at]![1]) at--;
  const [unit, size] = UNITS[at]!;

  const smallest = options.smallestUnit === "minute" ? MINUTE : SECOND;
  if (distance < smallest) return { value: 0, unit: "second", changesIn: isPast ? smallest - distance : distance + smallest };

  const count = Math.floor(distance / size);
  const next = UNITS[at + 1]?.[1] ?? Infinity;
  // Past: the count grows, or a larger unit takes over. Future: it falls just below a whole unit.
  const changesIn = isPast ? Math.min((count + 1) * size, next) - distance : distance - count * size + 1;
  const value = isPast ? -count : count;

  if (unit === "day" && options.timeZone) {
    const [today, sinceMidnight] = localDay(current, options.timeZone);
    const days = localDay(time, options.timeZone)[0] - today;
    // Midnight moves every calendar day by one. A clock change shifts it by an hour at most: the next look corrects it.
    return { value: days, unit, changesIn: Math.min(DAY - sinceMidnight, isPast ? next - distance : Math.max(1, distance - DAY + 1)) };
  }
  return { value, unit, changesIn };
}

export function write(relative: RelativeTimeValue, options: RelativeTimeFormatOptions): string {
  const { value, unit } = relative;
  // "yesterday" is a calendar day: 30 hours ago can be two of them away.
  const numeric = unit === "second" ? (value === 0 ? "auto" : "always") : unit === "day" && options.timeZone ? "auto" : "always";
  return cachedIntl(Intl.RelativeTimeFormat, options.locale ?? "en-US", { numeric, style: options.format ?? "long" }).format(value, unit);
}

/** The text for `date` as seen at `now`: "now", "12 seconds ago", "in 2 hours", "yesterday" (with `timeZone`). */
export function formatRelativeTime(date: Moment, now: Moment, options: RelativeTimeFormatOptions = {}): string {
  return Number.isNaN(timeOf(date)) ? "" : write(relativeTimeOf(date, now, options), options);
}
