import { clamp } from "../gestures/index.tsx";
import { isKnown, sensorReader, type SensorHistory, type SensorReader } from "./history.ts";
import { depthOf, sensorLimit, stopsOf, type SensorLimit, type SensorStop } from "./limits.ts";

/** What the picture of a sensor is made of. */
export interface SensorCurveOptions {
  /** What the sensor said: points, or a function. */
  history: SensorHistory;
  /** The oldest moment of the picture, in milliseconds since 1970. */
  from: number;
  /** The moment the picture ends at, in milliseconds since 1970. */
  to: number;
  /** Lowest and highest value of the picture. Left out, what the values and `comfort` need. */
  range?: readonly [low: number, high: number];
  /** Between which values it is comfortable, for the band behind the line. */
  comfort?: readonly [low: number, high: number];
  /** From where on a value is bad, for the colors. */
  limits?: readonly SensorLimit[];
}

/** A strip across the picture, in shares of its height. */
interface SensorBand {
  /** Where it begins, from the top. */
  top: number;
  /** How high the strip is. */
  height: number;
}

/** The moment that was furthest over a limit. */
interface WorstMoment {
  /** When it was, in milliseconds since 1970. */
  at: number;
  /** What the sensor said then. */
  value: number;
  /** The limit it had crossed. */
  limit: SensorLimit;
}

/** The picture of a sensor and everything a finger reads from it. */
export interface SensorCurve {
  /** The line, in a box of `SENSOR_BOX`. */
  path: string;
  /** How far from the top the line is, 0 to 1, at a share of the time. `undefined` where nothing is known. */
  y(share: number): number | undefined;
  /** The value at a share of the time. */
  value(share: number): number | undefined;
  /** The comfortable band behind the line, from the top. */
  band?: SensorBand;
  /** The colors of the line from the bottom to the top. */
  stops: SensorStop[];
  /** The moment furthest over a limit, if one was crossed. */
  worst?: WorstMoment;
}

/** The box the line is drawn in. The page stretches it to the size of the plot. */
export const SENSOR_BOX = { width: 960, height: 1000 } as const;
/** Values taken from the history: every six minutes of a day. */
const STEPS = 240;
/** Free room above and below the line, as a share of its height. */
const ROOM = 0.08;

/** The lowest and highest value of the picture, with a little room around what has to be seen. */
const rangeFor = (values: readonly number[]): readonly [low: number, high: number] => {
  let [low, high] = [Math.min(...values), Math.max(...values)];
  if (!(high >= low)) [low, high] = [0, 1];
  const room = (high - low || 1) * ROOM;
  return [low - room, high + room];
};

/** Draws the line through all values. It has a gap where one is missing. */
const pathOf = (values: readonly (number | undefined)[], top: (value: number) => number): string => {
  let path = "";
  let last: [x: number, y: number] | undefined;
  values.forEach((value, i) => {
    if (value === undefined) {
      last = undefined;
      return;
    }
    const x = (i * SENSOR_BOX.width) / STEPS;
    const y = Math.round(top(value) * SENSOR_BOX.height);
    path += last ? `${path.endsWith("l") ? "" : " "}${x - last[0]} ${y - last[1]}` : `M${x} ${y}l`;
    last = [x, y];
  });
  // A point with nothing on both sides is a dot of the round line end.
  return path.replace(/l(?=M|$)/g, "l0 0");
};

/** Whether a moment is worse than the worst one so far: danger before warning, then by how far it went. */
const isWorse = (next: WorstMoment, worst: WorstMoment | undefined): boolean => {
  if (!worst) return true;
  if (next.limit.level !== worst.limit.level) return next.limit.level === "danger";
  return depthOf(next.value, next.limit) > depthOf(worst.value, worst.limit);
};

/** Finds the moment that was furthest over a limit. */
const worstOf = (
  moments: readonly number[],
  read: SensorReader,
  limits: readonly SensorLimit[],
): WorstMoment | undefined => {
  let worst: WorstMoment | undefined;
  for (const at of moments) {
    const value = read(at);
    const limit = sensorLimit(value, limits);
    if (value === undefined || !limit) continue;
    const moment = { at, value, limit };
    if (isWorse(moment, worst)) worst = moment;
  }
  return worst;
};

/** Draws what a sensor said between two moments. The server draws with it and the finger reads with it. */
export function sensorCurve(options: SensorCurveOptions): SensorCurve {
  const { history, from, to, comfort, limits = [] } = options;
  const read = sensorReader(history);
  const steps = Array.from({ length: STEPS + 1 }, (_, i) => from + ((to - from) * i) / STEPS);
  const values = steps.map(read);
  const [low, high] = options.range ?? rangeFor([...values.filter(isKnown), ...(comfort ?? [])]);
  const height = high - low || 1;
  /** How far from the top a value stands, 0 to 1. */
  const top = (value: number): number => clamp((high - value) / height, 0, 1);
  /** The value at a share of the time. */
  const value = (share: number): number | undefined => read(from + (to - from) * clamp(share, 0, 1));

  const moments = typeof history === "function" ? steps : history.map(({ at }) => at);
  const seen = moments.filter((at) => at >= from && at <= to);
  return {
    path: pathOf(values, top),
    value,
    y(share) {
      const found = value(share);
      return found === undefined ? undefined : top(found);
    },
    band: comfort && { top: top(comfort[1]), height: top(comfort[0]) - top(comfort[1]) },
    stops: stopsOf(limits, (edge) => (edge - low) / height),
    worst: worstOf(seen, read, limits),
  } satisfies SensorCurve;
}
