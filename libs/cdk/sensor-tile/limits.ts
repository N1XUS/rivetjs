import { clamp } from "../gestures/index.tsx";

/** How bad it is that a limit was crossed. */
export type SensorLevel = "warning" | "danger";

/** From where on a value of a sensor is bad. */
export interface SensorLimit {
  /** The value from which on it counts. */
  value: number;
  /** On which side of the value it is bad. */
  side: "above" | "below";
  /** How bad it is on that side. */
  level: SensorLevel;
  /** In words, after the time: "too humid". */
  text?: string;
}

/** A step of the color from the bottom of the picture to the top. */
export interface SensorStop {
  /** The height as a share of the picture, 0 is the bottom. */
  offset: number;
  /** The limit that is crossed at this height, if there is one. */
  level?: SensorLevel;
}

/** The color changes over this share of the height, on both sides of a limit. */
const BLEND = 0.04;

/** How far a value has gone over a limit. Below zero it has not. */
export const depthOf = (value: number, { value: edge, side }: SensorLimit): number =>
  side === "above" ? value - edge : edge - value;

/** The limit a value has crossed, the worst one if there are several. */
export function sensorLimit(
  value: number | undefined,
  limits: readonly SensorLimit[] = [],
): SensorLimit | undefined {
  if (value === undefined) return undefined;
  const crossed = limits.filter((limit) => depthOf(value, limit) >= 0);
  return crossed.find(({ level }) => level === "danger") ?? crossed[0];
}

/** The colors of the picture by height. `place` tells how high a value is, as a share. */
export function stopsOf(limits: readonly SensorLimit[], place: (value: number) => number): SensorStop[] {
  const stops: SensorStop[] = [];
  /** Changes the color around a limit, from what is below it to what is above. */
  const add = (value: number, below: SensorLevel | undefined, above: SensorLevel | undefined): void => {
    const offset = place(value);
    stops.push({ offset: clamp(offset - BLEND, 0, 1), level: below });
    stops.push({ offset: clamp(offset + BLEND, 0, 1), level: above });
  };
  const sorted = [...limits].sort((a, b) => a.value - b.value);
  const under = sorted.filter(({ side }) => side === "below");
  const over = sorted.filter(({ side }) => side === "above");
  under.forEach((limit, i) => add(limit.value, limit.level, under[i + 1]?.level));
  over.forEach((limit, i) => add(limit.value, over[i - 1]?.level, limit.level));
  return stops.length ? stops : [{ offset: 0 }];
}
