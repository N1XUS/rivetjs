/** One value of a sensor. `null`: it said nothing until the next one. */
export interface SensorPoint {
  /** The moment it was measured, in milliseconds since 1970. */
  at: number;
  /** What was measured, or `null` from where on nothing is known. */
  value: number | null;
}

/** Points in the order of time, or a function that knows the value of any moment. */
export type SensorHistory = readonly SensorPoint[] | ((at: number) => number | null | undefined);

/** Reads what a sensor said at any moment. */
export type SensorReader = (at: number) => number | undefined;

/** Whether a sensor said something that can be drawn. */
export const isKnown = (value: number | null | undefined): value is number =>
  typeof value === "number" && Number.isFinite(value);

/** Reads a history at any moment. Between points the line is smooth and never goes past them; before the first and after a `null` it is unknown. */
export function sensorReader(history: SensorHistory): SensorReader {
  if (typeof history !== "function") return pointReader(history);
  return (at) => {
    const value = history(at);
    return isKnown(value) ? value : undefined;
  };
}

/** How many points are not later than a moment. */
const countUntil = (points: readonly SensorPoint[], at: number): number => {
  let low = 0;
  let high = points.length;
  while (low < high) {
    const middle = (low + high) >> 1;
    if (points[middle]!.at <= at) low = middle + 1;
    else high = middle;
  }
  return low;
};

/** Reads between points with a monotone cubic: smooth, and never past the values on both sides. */
function pointReader(points: readonly SensorPoint[]): SensorReader {
  /** How steep the straight line from a point to the next one is. */
  const slope = (i: number): number | undefined => {
    const [a, b] = [points[i], points[i + 1]];
    if (!a || !b || !isKnown(a.value) || !isKnown(b.value) || b.at <= a.at) return undefined;
    return (b.value - a.value) / (b.at - a.at);
  };
  /** How steep the curve is at a point: flat at a top, else no steeper than the lines on both sides allow. */
  const tangent = (i: number): number => {
    const before = slope(i - 1);
    const after = slope(i);
    if (before === undefined || after === undefined) return before ?? after ?? 0;
    return before * after <= 0 ? 0 : (2 * before * after) / (before + after);
  };

  return (at) => {
    const next = countUntil(points, at);
    const a = points[next - 1];
    if (!a || !isKnown(a.value)) return undefined;
    const b = points[next];
    // The last value holds: a sensor speaks when something changed.
    if (!b || !isKnown(b.value)) return a.value;
    const width = b.at - a.at;
    const t = (at - a.at) / width;
    const s = 1 - t;
    return (
      (1 + 2 * t) * s * s * a.value +
      t * s * s * width * tangent(next - 1) +
      t * t * (3 - 2 * t) * b.value -
      t * t * s * width * tangent(next)
    );
  };
}
