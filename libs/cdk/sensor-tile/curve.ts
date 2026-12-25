// What a sensor said, as a curve, as marks and in levels. Pure functions: the server draws with them and the finger reads with them.

/** One value of a sensor. `null`: it said nothing until the next one. */
export interface SensorPoint {
  /** Milliseconds since 1970. */
  at: number;
  value: number | null;
}

/** Points in the order of time, or a function that knows the value of any moment. */
export type SensorHistory = readonly SensorPoint[] | ((at: number) => number | null | undefined);

/** From when to when something was on. Without `to` it still is. */
export interface SensorEvent {
  from: number;
  to?: number;
}

export type SensorLevel = "warning" | "danger";

export interface SensorLimit {
  value: number;
  /** On which side of the value it is bad. */
  side: "above" | "below";
  level: SensorLevel;
  /** In words, after the time: "too humid". */
  text?: string;
}

export interface SensorCurveOptions {
  history: SensorHistory;
  from: number;
  to: number;
  /** Lowest and highest value of the picture. Left out, what the values and `comfort` need. */
  range?: readonly [low: number, high: number];
  comfort?: readonly [low: number, high: number];
  limits?: readonly SensorLimit[];
}

/** A step of the colour from the bottom of the picture to the top. */
export interface SensorStop {
  /** 0 is the bottom. */
  offset: number;
  level?: SensorLevel;
}

export interface SensorCurve {
  /** The line, in a box of `SENSOR_BOX`. */
  path: string;
  /** How far from the top the line is, 0 to 1, at a share of the time. `undefined` where nothing is known. */
  y(share: number): number | undefined;
  /** The value at a share of the time. */
  value(share: number): number | undefined;
  /** The comfortable band, from the top. */
  band?: { top: number; height: number };
  stops: SensorStop[];
  /** The moment furthest over a limit. */
  worst?: { at: number; value: number; limit: SensorLimit };
}

export const SENSOR_BOX = { width: 960, height: 1000 } as const;
/** Values taken from the history: every six minutes of a day. */
const STEPS = 240;
/** Half hours of a day. */
export const SENSOR_MARKS = 48;
const MINUTE = 60_000;
/** The colour changes over this share of the height, on both sides of a limit. */
const BLEND = 0.04;

const clamp = (value: number, min: number, max: number): number => Math.min(max, Math.max(min, value));
const isKnown = (value: number | null | undefined): value is number => typeof value === "number" && Number.isFinite(value);

/** Reads a history at any moment. Between points the line is smooth and never goes past them; before the first and after a `null` it is unknown. */
export function sensorReader(history: SensorHistory): (at: number) => number | undefined {
  if (typeof history === "function")
    return (at) => {
      const value = history(at);
      return isKnown(value) ? value : undefined;
    };
  const points = history;
  const slope = (i: number): number | undefined => {
    const a = points[i];
    const b = points[i + 1];
    return a && b && isKnown(a.value) && isKnown(b.value) && b.at > a.at ? (b.value - a.value) / (b.at - a.at) : undefined;
  };
  /** Of the curve at a point: flat at a top, else no steeper than the lines on both sides allow. */
  const tangent = (i: number): number => {
    const before = slope(i - 1);
    const after = slope(i);
    if (before === undefined || after === undefined) return before ?? after ?? 0;
    return before * after <= 0 ? 0 : (2 * before * after) / (before + after);
  };
  return (at) => {
    let low = 0;
    let high = points.length;
    while (low < high) {
      const middle = (low + high) >> 1;
      if (points[middle]!.at <= at) low = middle + 1;
      else high = middle;
    }
    const a = points[low - 1];
    if (!a || !isKnown(a.value)) return undefined;
    const b = points[low];
    // The last value holds: a sensor speaks when something changed.
    if (!b || !isKnown(b.value)) return a.value;
    const width = b.at - a.at;
    const t = (at - a.at) / width;
    const s = 1 - t;
    return (1 + 2 * t) * s * s * a.value + t * s * s * width * tangent(low - 1) + t * t * (3 - 2 * t) * b.value - t * t * s * width * tangent(low);
  };
}

const depthOf = (value: number, { value: edge, side }: SensorLimit): number => (side === "above" ? value - edge : edge - value);

/** The limit a value has crossed, the worst one if there are several. */
export function sensorLimit(value: number | undefined, limits: readonly SensorLimit[] = []): SensorLimit | undefined {
  if (value === undefined) return undefined;
  let found: SensorLimit | undefined;
  for (const limit of limits) if (depthOf(value, limit) >= 0 && (!found || (limit.level === "danger" && found.level === "warning"))) found = limit;
  return found;
}

const stopsOf = (limits: readonly SensorLimit[], place: (value: number) => number): SensorStop[] => {
  const stops: SensorStop[] = [];
  const add = (value: number, below: SensorLevel | undefined, above: SensorLevel | undefined): void => {
    const offset = place(value);
    stops.push({ offset: clamp(offset - BLEND, 0, 1), level: below }, { offset: clamp(offset + BLEND, 0, 1), level: above });
  };
  const sorted = [...limits].sort((a, b) => a.value - b.value);
  const under = sorted.filter(({ side }) => side === "below");
  const over = sorted.filter(({ side }) => side === "above");
  under.forEach((limit, i) => add(limit.value, limit.level, under[i + 1]?.level));
  over.forEach((limit, i) => add(limit.value, over[i - 1]?.level, limit.level));
  return stops.length ? stops : [{ offset: 0 }];
};

export function sensorCurve({ history, from, to, range, comfort, limits = [] }: SensorCurveOptions): SensorCurve {
  const read = sensorReader(history);
  const values = Array.from({ length: STEPS + 1 }, (_, i) => read(from + ((to - from) * i) / STEPS));
  const known = values.filter(isKnown);
  let [low, high] = range ?? [Math.min(...known, ...(comfort ?? [])), Math.max(...known, ...(comfort ?? []))];
  if (!range) {
    if (!(high >= low)) [low, high] = [0, 1];
    const room = (high - low || 1) * 0.08;
    [low, high] = [low - room, high + room];
  }
  const height = high - low || 1;
  const top = (value: number): number => clamp((high - value) / height, 0, 1);

  let path = "";
  let last: [x: number, y: number] | undefined;
  values.forEach((value, i) => {
    if (value === undefined) return void (last = undefined);
    const x = (i * SENSOR_BOX.width) / STEPS;
    const y = Math.round(top(value) * SENSOR_BOX.height);
    path += last ? `${path.endsWith("l") ? "" : " "}${x - last[0]} ${y - last[1]}` : `M${x} ${y}l`;
    last = [x, y];
  });
  // A point with nothing on both sides is a dot of the round line end.
  path = path.replace(/l(?=M|$)/g, "l0 0");

  let worst: SensorCurve["worst"];
  const moments = typeof history === "function" ? values.map((_, i) => from + ((to - from) * i) / STEPS) : history.map(({ at }) => at);
  for (const at of moments) {
    if (at < from || at > to) continue;
    const value = read(at);
    const limit = sensorLimit(value, limits);
    if (value === undefined || !limit) continue;
    const isWorse = !worst || (limit.level === worst.limit.level ? depthOf(value, limit) > depthOf(worst.value, worst.limit) : limit.level === "danger");
    if (isWorse) worst = { at, value, limit };
  }

  const value = (share: number): number | undefined => read(from + (to - from) * clamp(share, 0, 1));
  return {
    path,
    value,
    y: (share) => {
      const found = value(share);
      return found === undefined ? undefined : top(found);
    },
    band: comfort && { top: top(comfort[1]), height: top(comfort[0]) - top(comfort[1]) },
    stops: stopsOf(limits, (edge) => (edge - low) / height),
    worst,
  };
}

/** Minutes something was on, for every slot between two moments. Something short counts as a minute. */
export function sensorMarks(events: readonly SensorEvent[], from: number, to: number, count: number = SENSOR_MARKS): number[] {
  const width = (to - from) / count;
  return Array.from({ length: count }, (_, i) => {
    const start = from + i * width;
    const end = start + width;
    let minutes = 0;
    for (const event of events) {
      const off = event.to ?? to;
      if (off < start || event.from >= end) continue;
      // One that ends exactly here belongs to the slot before.
      if (off === start && event.from < start) continue;
      minutes += Math.max(event.from >= start ? 1 : 0, (Math.min(off, end) - Math.max(event.from, start)) / MINUTE);
    }
    return Math.round(minutes);
  });
}

/** Whether something was on at a moment, give or take `slack` milliseconds: a finger is not exact. */
export const sensorIsOn = (events: readonly SensorEvent[], at: number, slack = 0): boolean =>
  events.some((event) => event.from <= at + slack && (event.to ?? Infinity) > at - slack);

/** How tall a mark is, in pixels. */
export const sensorMarkHeight = (minutes: number): number => (minutes ? 14 + Math.min(30, minutes) : 5);
