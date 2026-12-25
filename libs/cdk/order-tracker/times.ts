// Times of an order: what they read like, and where they stand on an axis. Pure functions with an explicit time zone, the same on the
// server and in the browser.
import { cachedIntl } from "../i18n/intl-cache.ts";

/** A `Date`, milliseconds, or an ISO text with a zone. */
export type OrderTime = Date | number | string;
/** From, to. */
export type OrderWindow = readonly [OrderTime, OrderTime];

export interface TimeFormat {
  /** @default "en-US" */
  locale?: string;
  /** `"Europe/Berlin"`: where the parcel arrives. */
  timeZone: string;
}

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

export const timeOf = (time: OrderTime): number => (typeof time === "number" ? time : new Date(time).getTime());

const formatOf = ({ locale, timeZone }: TimeFormat, options: Intl.DateTimeFormatOptions): Intl.DateTimeFormat =>
  cachedIntl(Intl.DateTimeFormat, locale ?? "en-US", { ...options, timeZone });
/** Versions of ICU differ in which kind of space they write, so the server and the browser would too. */
const plain = (text: string): string => text.replace(/[\u00a0\u2009\u202f]/g, " ");

const CLOCK: Intl.DateTimeFormatOptions = { hour: "numeric", minute: "2-digit" };

/** `13:35 – 14:30`, one time when both are the same, and days when it is a day or longer: `Dec 28 – 30`. */
export function formatWindow([from, to]: OrderWindow, format: TimeFormat): string {
  const [start, end] = [timeOf(from), timeOf(to)];
  const shape = formatOf(format, end - start >= DAY ? { month: "short", day: "numeric" } : CLOCK);
  return plain(end - start < MINUTE ? shape.format(start) : shape.formatRange(start, end));
}

/** `Tue 13:10` */
export const formatMoment = (time: OrderTime, format: TimeFormat): string => plain(formatOf(format, { weekday: "short", ...CLOCK }).format(timeOf(time)));

export interface AxisMark {
  /** 0 to 1. */
  at: number;
  text: string;
}

export interface WindowAxis {
  /** Where the window stands on it, 0 to 1. */
  from: number;
  to: number;
  marks: AxisMark[];
}

/**
 * The axis is what was promised, with some room around it. It stays while the window on it gets narrower or later, and only grows when
 * the window leaves it.
 */
export function windowAxis(window: OrderWindow, promised: OrderWindow | undefined, format: TimeFormat): WindowAxis {
  const [start, end] = [timeOf(window[0]), timeOf(window[1])];
  const [first, last] = promised ? [timeOf(promised[0]), timeOf(promised[1])] : [start, end];
  const long = Math.max(last - first, 2 * HOUR);
  const left = Math.min(first - long * 0.2, start - long * 0.1);
  const right = Math.max(last + long * 0.3, end + long * 0.15);
  const share = (time: number): number => +((time - left) / (right - left)).toFixed(4);
  return { from: share(start), to: share(end), marks: marksOf(left, right, format).map(({ time, text }) => ({ at: share(time), text })) };
}

/** Whole hours or days, not more than there is room for. */
function marksOf(left: number, right: number, format: TimeFormat): { time: number; text: string }[] {
  const hours = (right - left) / HOUR;
  // Read by us, not by people: Latin digits.
  const clock = formatOf({ timeZone: format.timeZone }, { hour: "numeric", minute: "numeric", hourCycle: "h23" });
  const read = (time: number, type: "hour" | "minute"): number => Number(clock.formatToParts(time).find((part) => part.type === type)!.value);
  const step = hours <= 6 ? 1 : hours <= 12 ? 2 : hours <= 18 ? 3 : hours <= 30 ? 6 : 24;
  const text = formatOf(format, step < 24 ? { hour: "numeric" } : { weekday: "short", day: "numeric" });
  // Not under the round ends of the axis.
  const edge = (right - left) * 0.05;
  const from = left + edge;
  const marks: { time: number; text: string }[] = [];
  // Time zones have half hours too.
  for (let time = Math.ceil(from / MINUTE) * MINUTE + ((60 - read(from + MINUTE - 1, "minute")) % 60) * MINUTE; time <= right - edge; time += HOUR)
    if (read(time, "hour") % step === 0) marks.push({ time, text: plain(text.format(time)) });
  const every = Math.ceil(marks.length / 6);
  return marks.filter((_, i) => i % every === 0);
}
