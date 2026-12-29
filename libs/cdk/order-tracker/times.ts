import { cachedIntl } from "../i18n/intl-cache.ts";
import type { OrderTime, OrderWindow, TimeFormat, TimePlace } from "./types.ts";

export const MINUTE = 60_000;
export const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

const CLOCK: Intl.DateTimeFormatOptions = { hour: "numeric", minute: "2-digit" };
const DATE: Intl.DateTimeFormatOptions = { month: "short", day: "numeric" };

/** Turns a time an app gives into milliseconds. */
export const timeOf = (time: OrderTime): number =>
  typeof time === "number" ? time : new Date(time).getTime();

/** Finds the formatter for a language and a zone, shared by all trackers on the page. */
export const formatterOf = (
  { locale, timeZone }: Pick<TimeFormat, "locale" | "timeZone">,
  options: Intl.DateTimeFormatOptions,
): Intl.DateTimeFormat => cachedIntl(Intl.DateTimeFormat, locale ?? "en-US", { ...options, timeZone });

/** Writes usual spaces: versions of ICU differ in the kind they use, so the server and the browser would too. */
const plain = (text: string): string => text.replace(/[\u00a0\u2009\u202f]/g, " ");

/** Asks the app for its way to write a time. */
const ownText = (time: number, place: TimePlace, { formatTime }: TimeFormat): string | undefined =>
  formatTime?.(new Date(time), place);

/** Writes a time for its place: the way of the app, or that of the language. */
export const timeText = (
  time: number,
  place: TimePlace,
  format: TimeFormat,
  formatter: Intl.DateTimeFormat,
): string => ownText(time, place, format) ?? plain(formatter.format(time));

/** Picks what a window is written with: days when it is a day or longer, else hours and minutes. */
const windowFormatter = (length: number, format: TimeFormat): Intl.DateTimeFormat =>
  formatterOf(format, length >= DAY ? DATE : CLOCK);

/** `13:35 – 14:30`, one time when both are the same, and days when it is a day or longer: `Dec 28 – 30`. */
export function formatWindow([from, to]: OrderWindow, format: TimeFormat): string {
  const [start, end] = [timeOf(from), timeOf(to)];
  const isMoment = end - start < MINUTE;
  if ([start, end].some((time) => ownText(time, "window", format) !== undefined)) {
    const [first, last] = windowEnds([from, to], format);
    return isMoment || first === last ? first : `${first} – ${last}`;
  }
  const formatter = windowFormatter(end - start, format);
  return plain(isMoment ? formatter.format(start) : formatter.formatRange(start, end));
}

/** Both ends on their own: `["13:35", "14:30"]`. */
export function windowEnds([from, to]: OrderWindow, format: TimeFormat): [from: string, to: string] {
  const [start, end] = [timeOf(from), timeOf(to)];
  const formatter = windowFormatter(end - start, format);
  return [timeText(start, "window", format, formatter), timeText(end, "window", format, formatter)];
}

/** Writes the time of a note with its weekday: `Tue 13:10`. */
export const formatMoment = (time: OrderTime, format: TimeFormat): string =>
  timeText(timeOf(time), "note", format, formatterOf(format, { weekday: "short", ...CLOCK }));
