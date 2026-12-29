/** From when to when something was on. */
export interface SensorEvent {
  /** When it went on, in milliseconds since 1970. */
  from: number;
  /** When it went off. Without it, it still is on. */
  to?: number;
}

/** Marks for a day, one for each half hour. */
export const SENSOR_MARKS = 48;
/** Milliseconds of a minute, the unit the marks count in. */
const MINUTE = 60_000;

/** Minutes of an event inside a slot. Something short counts as a minute, in the slot where it began. */
const minutesIn = (event: SensorEvent, start: number, end: number, now: number): number => {
  const off = event.to ?? now;
  // One that ends exactly here belongs to the slot before.
  const isBefore = off < start || (off === start && event.from < start);
  if (isBefore || event.from >= end) return 0;
  const minutes = (Math.min(off, end) - Math.max(event.from, start)) / MINUTE;
  return Math.max(event.from >= start ? 1 : 0, minutes);
};

/** Minutes something was on, for every slot between two moments. */
export function sensorMarks(
  events: readonly SensorEvent[],
  from: number,
  to: number,
  count: number = SENSOR_MARKS,
): number[] {
  const width = (to - from) / count;
  return Array.from({ length: count }, (_, i) => {
    const start = from + i * width;
    return Math.round(events.reduce((sum, event) => sum + minutesIn(event, start, start + width, to), 0));
  });
}

/** Whether something was on at a moment, give or take `slack` milliseconds: a finger is not exact. */
export const sensorIsOn = (events: readonly SensorEvent[], at: number, slack = 0): boolean =>
  events.some((event) => event.from <= at + slack && (event.to ?? Infinity) > at - slack);

/** How tall a mark is for so many minutes, in pixels. */
export const sensorMarkHeight = (minutes: number): number => (minutes ? 14 + Math.min(30, minutes) : 5);
