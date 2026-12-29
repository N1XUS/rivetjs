import { BRANCHES_ROW } from "./units.ts";

/** A place in the drawing, in units. */
export type Point = readonly [x: number, y: number];

/** One line between two dots: straight in a lane, with one bend beside a dot. */
export interface Curve {
  /** The lower end, at the older commit. */
  from: Point;
  /** Where the bend meets the straight part. */
  bend: Point;
  /** The upper end, at the younger commit. */
  to: Point;
  /** Height of the bend, at most one row. */
  height: number;
  /** A merge bends at its upper end, a new branch at its lower one. */
  isMerge: boolean;
}

/** How far the bend pulls, in parts of its height. */
const PULL = 0.55;
/** Into how many straight pieces a bend is cut to move something along it. */
const PIECES = 12;

/** Finds the way of a line from an older commit up to a younger one. */
export function branchesCurve(from: Point, to: Point, isMerge: boolean): Curve {
  const height = Math.min(BRANCHES_ROW, Math.max(0, from[1] - to[1]));
  const bend: Point = isMerge ? [from[0], to[1] + height] : [to[0], from[1] - height];
  return { from, to, height, isMerge, bend };
}

/** Writes a line as the `d` of an SVG path. */
export function curvePath({ from, bend, to, height, isMerge }: Curve): string {
  if (from[0] === to[0]) return `M${write(from)}L${write(to)}`;
  const pull = height * PULL;
  /** Writes the bend between two points, which leaves and arrives upright. */
  const arc = (a: Point, b: Point): string =>
    `C${write([a[0], a[1] - pull])} ${write([b[0], b[1] + pull])} ${write(b)}`;
  return isMerge
    ? `M${write(from)}L${write(bend)}${arc(bend, to)}`
    : `M${write(from)}${arc(from, bend)}L${write(to)}`;
}

/** The same line as points, to move something along it. */
export function curvePoints({ from, bend, to, height, isMerge }: Curve): Point[] {
  if (from[0] === to[0]) return [from, to];
  const pull = height * PULL;
  const [a, b] = isMerge ? [bend, to] : [from, bend];
  const arc = Array.from({ length: PIECES + 1 }, (_, i) => pointOnBend(a, b, pull, i / PIECES));
  return isMerge ? [from, ...arc] : [...arc, to];
}

/** The place after `share` of the way, 0 to 1. */
export function pointOnWay(points: readonly Point[], share: number): Point {
  const lengths = [0];
  for (let i = 1; i < points.length; i++)
    lengths.push(lengths[i - 1]! + distance(points[i - 1]!, points[i]!));
  const goal = share * lengths.at(-1)!;
  let i = 1;
  while (i < points.length - 1 && lengths[i]! < goal) i++;
  const [a, b] = [points[i - 1]!, points[i] ?? points[i - 1]!];
  const [start, end] = [lengths[i - 1]!, lengths[i]!];
  const part = end > start ? (goal - start) / (end - start) : 1;
  return [a[0] + (b[0] - a[0]) * part, a[1] + (b[1] - a[1]) * part];
}

/** Writes a point as SVG wants it, with two decimals at most. */
const write = ([x, y]: Point): string => `${+x.toFixed(2)} ${+y.toFixed(2)}`;

/** Length of the straight way between two points. */
const distance = (a: Point, b: Point): number => Math.hypot(b[0] - a[0], b[1] - a[1]);

/** A point of the bend from `a` to `b`: a cubic curve whose handles stand upright. */
function pointOnBend(a: Point, b: Point, pull: number, t: number): Point {
  const u = 1 - t;
  const start = u * u * (u + 3 * t);
  const end = t * t * (t + 3 * u);
  return [
    a[0] * start + b[0] * end,
    u * u * u * a[1] + 3 * u * u * t * (a[1] - pull) + 3 * u * t * t * (b[1] + pull) + t * t * t * b[1],
  ];
}
