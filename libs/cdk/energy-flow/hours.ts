import { clamp } from "../gestures/index.tsx";
import type { EnergyFlowOptions } from "./types.ts";

/** An hour in milliseconds. The time of a day is counted in hours from its start. */
const HOUR = 3_600_000;
/** A step of the slider, in hours. */
const STEP = 0.5;
/** Near enough to now to mean it, in hours. */
const SNAP = 0.35;

/** The day shown, in hours from its start. */
export interface Hours {
  /** The moment that is now. */
  now(): number;
  /** The end of the day shown. */
  last(): number;
  /** Hours of a moment, which is in milliseconds since 1970. */
  of(at: number): number;
  /** The moment at so many hours, in milliseconds since 1970. */
  toTime(hours: number): number;
  /** Keeps a moment in the day, and takes now when it is near. */
  settle(hours: number): number;
  /** Steps of the slider for a moment. */
  toSteps(hours: number): string;
  /** The moment of so many steps of the slider, inside of the day. */
  fromSteps(steps: number): number;
}

/** Counts the time of a picture in hours. */
export function createHours(options: EnergyFlowOptions): Hours {
  const hours: Hours = {
    now: () => hours.of(options.now),
    last: () => hours.of(options.to),
    of: (at) => (at - options.from) / HOUR,
    toTime: (count) => options.from + count * HOUR,
    settle(count) {
      const target = clamp(count, 0, hours.last());
      return Math.abs(target - hours.now()) < SNAP ? hours.now() : target;
    },
    toSteps: (count) => String(Math.round(count / STEP)),
    fromSteps: (steps) => clamp(steps * STEP, 0, hours.last()),
  };
  return hours;
}
