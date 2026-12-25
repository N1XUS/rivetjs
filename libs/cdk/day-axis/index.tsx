// `@rivetjs/cdk/day-axis`: the hours under a chart of a day, and the time of a moment in words. Pure functions: the server and the
// browser say the same, because the time zone is given and not that of the machine.
import { cachedIntl } from "../i18n/intl-cache.ts";

/** An hour, in milliseconds. */
export const HOUR = 3_600_000;
const MINUTE = 60_000;

export interface HourMark {
  /** Milliseconds since 1970. */
  at: number;
  /** Where it is between both ends, 0 to 1. */
  share: number;
  /** 0 to 23, on the clocks of the time zone. */
  hour: number;
}

export interface HourMarksOptions {
  /** Hours that can be divided by this one get a mark. @default 6 */
  every?: number;
  /** IANA name: `"Europe/Kyiv"`. @default "UTC" */
  timeZone?: string;
}

/** Hour and minute that the clocks there show. */
const clockAt = (at: number, timeZone: string): [hour: number, minute: number] => {
  const parts = cachedIntl(Intl.DateTimeFormat, "en-US", { hour: "numeric", minute: "numeric", hourCycle: "h23", timeZone }).formatToParts(at);
  const read = (type: string): number => Number(parts.find((part) => part.type === type)?.value ?? 0);
  return [read("hour") % 24, read("minute")];
};

/** Full hours between two moments, as the clocks there show them, also on the day they are changed. Both ends count. */
export function hourMarks(from: number, to: number, { every = 6, timeZone = "UTC" }: HourMarksOptions = {}): HourMark[] {
  const marks: HourMark[] = [];
  if (!(to > from)) return marks;
  const [, minute] = clockAt(from, timeZone);
  const start = Math.floor(from / MINUTE) * MINUTE;
  let at = start === from && minute === 0 ? from : start + (60 - minute) * MINUTE;
  for (; at <= to; at += HOUR) {
    const [hour] = clockAt(at, timeZone);
    if (hour % every === 0) marks.push({ at, share: (at - from) / (to - from), hour });
  }
  return marks;
}

/** Engines do not agree on the space before AM and PM, and a time is not broken over two lines. */
const plain = (text: string): string => text.replace(/\s/g, "\u00a0");

/** "15:10" or "3:10 PM", as the language writes it. */
export const timeText = (at: number, locale: string, timeZone = "UTC"): string =>
  plain(cachedIntl(Intl.DateTimeFormat, locale, { hour: "numeric", minute: "2-digit", timeZone }).format(at));

/** Only the hour, short enough for an axis: "06" or "6 AM". */
export const hourText = (at: number, locale: string, timeZone = "UTC"): string =>
  cachedIntl(Intl.DateTimeFormat, locale, { hour: "numeric", timeZone })
    .formatToParts(at)
    .filter(({ type }) => type === "hour" || type === "dayPeriod")
    .map(({ value }) => value)
    .join("\u00a0");

/** The day there, as a number that grows by one every midnight. */
const dayAt = (at: number, timeZone: string): number => {
  const parts = cachedIntl(Intl.DateTimeFormat, "en-US", { year: "numeric", month: "numeric", day: "numeric", timeZone }).formatToParts(at);
  const read = (type: string): number => Number(parts.find((part) => part.type === type)?.value ?? 0);
  return Date.UTC(read("year"), read("month") - 1, read("day")) / (24 * HOUR);
};

/** A moment that is not long ago: "15:10" today, "Yesterday 23:10", and the weekday before that: "Mon 23:10". */
export const clockText = (at: number, now: number, locale: string, timeZone = "UTC"): string => {
  const time = timeText(at, locale, timeZone);
  const days = dayAt(at, timeZone) - dayAt(now, timeZone);
  if (days === 0) return time;
  const day =
    days === -1
      ? cachedIntl(Intl.RelativeTimeFormat, locale, { numeric: "auto" }).format(-1, "day")
      : cachedIntl(Intl.DateTimeFormat, locale, { weekday: "short", timeZone }).format(at);
  return `${day.charAt(0).toLocaleUpperCase(locale)}${day.slice(1)} ${time}`;
};
