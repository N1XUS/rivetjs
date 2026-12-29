import type { Point } from "../plan.ts";

/** The shape of a thing for a finger: the hull around its corners and around a square of 44 px in its middle. */
export function thingShape(points: readonly Point[], least = 44): Point[] {
  /** The middle of all points along one axis. */
  const middle = (axis: 0 | 1): number => {
    const all = points.map((point) => point[axis]);
    return (Math.min(...all) + Math.max(...all)) / 2;
  };
  const [x, y, half] = [middle(0), middle(1), least / 2];
  const all: Point[] = [
    ...points,
    [x - half, y - half],
    [x + half, y - half],
    [x + half, y + half],
    [x - half, y + half],
  ];
  all.sort((p, q) => p[0] - q[0] || p[1] - q[1]);
  return [...halfHull(all), ...halfHull(all.reverse())];
}

/** One side of the hull around points that are sorted from one end to the other, without its last point. */
function halfHull(points: readonly Point[]): Point[] {
  const hull: Point[] = [];
  for (const point of points) {
    while (hull.length > 1 && !isTurningOut(hull[hull.length - 2]!, hull[hull.length - 1]!, point))
      hull.pop();
    hull.push(point);
  }
  return hull.slice(0, -1);
}

/** Whether the way from `a` over `b` to `c` turns outwards, so that `b` is a corner of the hull. */
const isTurningOut = (a: Point, b: Point, c: Point): boolean =>
  (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]) > 0;
