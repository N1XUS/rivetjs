import { formatterOf, HOUR, MINUTE, timeOf, timeText } from "./times.ts";
import type { OrderWindow, TimeFormat, WindowAxis } from "./types.ts";

/** Up to so many hours on the axis there is a mark every so many hours. With more, there is one for each day. */
const MARK_STEPS = [
  { hours: 6, step: 1 },
  { hours: 12, step: 2 },
  { hours: 18, step: 3 },
  { hours: 30, step: 6 },
];
const EACH_DAY = 24;
/** There is room for so many marks. */
const MOST_MARKS = 6;

/**
 * The axis is what was promised, with some room around it. It stays while the window on it gets narrower or later, and only grows when
 * the window leaves it.
 */
export function windowAxis(
  window: OrderWindow,
  promised: OrderWindow | undefined,
  format: TimeFormat,
): WindowAxis {
  const [start, end] = window.map(timeOf) as [number, number];
  const [first, last] = (promised ?? window).map(timeOf) as [number, number];
  const length = Math.max(last - first, 2 * HOUR);
  const left = Math.min(first - length * 0.2, start - length * 0.1);
  const right = Math.max(last + length * 0.3, end + length * 0.15);
  /** Finds the place of a time on the axis, 0 to 1. */
  const share = (time: number): number => +((time - left) / (right - left)).toFixed(4);
  const marks = markTimes(left, right, format);
  return {
    from: share(start),
    to: share(end),
    marks: marks.map(({ time, text }) => ({ at: share(time), text })),
  };
}

/** A whole hour or day under the axis. */
interface MarkTime {
  /** The moment in milliseconds since 1970. */
  time: number;
  /** The hour or the day, as the language writes it. */
  text: string;
}

/** Finds the whole hours or days on the axis, and no more of them than there is room for. */
function markTimes(left: number, right: number, format: TimeFormat): MarkTime[] {
  const hours = (right - left) / HOUR;
  const step = MARK_STEPS.find((each) => hours <= each.hours)?.step ?? EACH_DAY;
  const formatter = formatterOf(
    format,
    step === EACH_DAY ? { weekday: "short", day: "numeric" } : { hour: "numeric" },
  );
  const clock = clockOf(format);
  // Not under the round ends of the axis.
  const edge = (right - left) * 0.05;
  const marks: MarkTime[] = [];
  for (let time = nextWholeHour(left + edge, clock); time <= right - edge; time += HOUR)
    if (clockPart(time, "hour", clock) % step === 0)
      marks.push({ time, text: timeText(time, "axis", format, formatter) });
  const every = Math.ceil(marks.length / MOST_MARKS);
  return marks.filter((_, i) => i % every === 0);
}

/** Finds the first whole hour from a time on. It is asked of the zone, because some have half hours. */
function nextWholeHour(time: number, clock: Intl.DateTimeFormat): number {
  const minutes = clockPart(time + MINUTE - 1, "minute", clock);
  return Math.ceil(time / MINUTE) * MINUTE + ((60 - minutes) % 60) * MINUTE;
}

/** Gets the clock of a zone. For us and not for people, so always in Latin digits. */
const clockOf = ({ timeZone }: TimeFormat): Intl.DateTimeFormat =>
  formatterOf({ timeZone }, { hour: "numeric", minute: "numeric", hourCycle: "h23" });

/** Reads one number off a clock. */
function clockPart(time: number, type: "hour" | "minute", clock: Intl.DateTimeFormat): number {
  return Number(clock.formatToParts(time).find((part) => part.type === type)!.value);
}
