import { plannedAt } from "@rivetjs/cdk/day-plan";
import type { DayStep } from "@rivetjs/cdk/day-plan";
import { clamp } from "@rivetjs/cdk/gestures";
import { SWEEP } from "@rivetjs/cdk/radial-dial";
import { computed, untrack } from "@rivetjs/reactivity";

import type { Temperature } from "./temperature.ts";

/** Marks around the whole ring, one for each half hour. */
const MARKS = 48;
/** The first mark of the ring stands at this hour, so that midnight is at the bottom. */
const FIRST_HOUR = 2;
/** Degrees from one mark of the ring to the next. */
const MARK_ANGLE = 360 / MARKS;

/** The places of the marks, from the first one on. */
export const DAY_MARKS = Array.from({ length: MARKS }, (_, index) => index);

/** What the marks of the day depend on. All of it is tracked. */
interface DaySource {
  /** The temperatures of the thermostat, for the handle and the limits. */
  temperature: Temperature;
  /** What it does through the day, empty without a plan. */
  plan: () => readonly DayStep[];
  /** The hour of the day, if it is known. */
  time: () => number | undefined;
  /** Whether the ring shows the day. */
  isResting: () => boolean;
}

/** The marks of the day on the ring, each by its place. */
export interface DayMarks {
  /** Whether there is a day to show at all. */
  isThere: () => boolean;
  /** Length, warmth and distance to the handle, as CSS variables. */
  style: (index: number) => Record<string, string>;
  /** Whether this half hour is the one of now. */
  isNow: (index: number) => boolean;
  /** Whether this half hour of today is over. */
  isPast: (index: number) => boolean;
}

/** Brings an index that ran over an end back onto the ring. */
const aroundRing = (index: number): number => ((index % MARKS) + MARKS) % MARKS;
/** The hour of the day at a mark. */
const hourAt = (index: number): number => (FIRST_HOUR + index / 2) % 24;
/** The mark that stands for an hour of the day. */
const markAt = (hour: number): number => (Math.floor(hour * 2) + MARKS - FIRST_HOUR * 2) % MARKS;
/** Degrees from the top for a temperature, clockwise. */
const angleOf = (value: number, { min, max }: Temperature): number =>
  ((clamp(value, min(), max()) - min()) / (max() - min())) * SWEEP - SWEEP / 2;

/** Angles of the handle, the room and the hour, as CSS variables for the ring. */
export const createTurns = ({ temperature, time }: Pick<DaySource, "temperature" | "time">) =>
  computed(() => {
    const handle = angleOf(temperature.wanted(), temperature);
    const room = angleOf(temperature.room(), temperature);
    const hour = (time() ?? 0) * 15 - 180;
    return {
      "--climate-dial-from": `${Math.min(handle, room).toFixed(2)}deg`,
      "--climate-dial-to": `${Math.max(handle, room).toFixed(2)}deg`,
      "--climate-dial-room": `${room.toFixed(2)}deg`,
      // The short way round from the handle to the hour.
      "--climate-dial-hand": `${(((hour - handle + 900) % 360) - 180).toFixed(2)}deg`,
    };
  });

/** Works out how each half hour of the day looks on the ring. */
export function createDayMarks({ temperature, plan, time, isResting }: DaySource): DayMarks {
  const { max, min, wanted } = temperature;
  /** What is set by hand, for the plan. Nobody sees the day while the dial turns. */
  const held = computed((): number => (isResting() ? wanted() : untrack(wanted)));

  return {
    isThere: () => plan().length > 0,
    isNow: (index) => time() !== undefined && markAt(time()!) === index,
    isPast: (index) => hourAt(index) < (time() ?? 0),
    style(index) {
      const now = time() ?? 0;
      const value = plannedAt(plan(), hourAt(index) + 0.25, now, held());
      const all = [...plan().map((step) => step.value), held()];
      const [low, high] = [Math.min(...all), Math.max(...all)];
      // By the share of the dial, not by degrees: a day in Fahrenheit looks the same.
      const long = clamp(7 + ((value - low) / (max() - min())) * 72 + 3, 6, 34);
      const warm = high > low ? (value - low) / (high - low) : 0.5;
      const handle = (angleOf(held(), temperature) + SWEEP / 2) / MARK_ANGLE;
      const away = Math.abs(aroundRing(index - handle + MARKS * 1.5) - MARKS / 2) / (MARKS / 2);
      return {
        "--long": (long + (markAt(now) === index ? 6 : 0)).toFixed(1),
        "--warm": warm.toFixed(2),
        "--away": away.toFixed(2),
      };
    },
  } satisfies DayMarks;
}
