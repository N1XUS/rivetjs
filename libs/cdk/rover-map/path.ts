// The way of a robot through rooms or lawns: through the gaps in the walls, or around the house, then up and down in lanes. Pure functions:
// an estimate before it starts, and a robot for a demo or a test. A real one reports where it is.
import { homeBounds, isIn, type Box, type HomePlanShape, type Point } from "../home-plan/plan.ts";
import type { HomeMapPlace } from "../home-plan/map.ts";

/** A point on the way. `isWorking`: it cleans or mows on the way here. `part`: the room or the zone it is in. */
export type RoverPoint = readonly [x: number, y: number, isWorking?: boolean, part?: string];

export interface RoverPathOptions {
  /** @default "home" */
  place?: HomeMapPlace;
  /** Rooms or zones, in the order they are done. */
  order: readonly string[];
  from: Point;
  /** Where it goes in the end: its dock. */
  to?: Point;
  /** Between two lanes. @default 15 */
  lane?: number;
  /** Between the middle of the robot and a wall. @default 11 */
  clearance?: number;
}

export interface RoverPath {
  points: readonly RoverPoint[];
  /** In units of the plan. */
  length: number;
}

export interface RoverMoment {
  at: Point;
  part: string | undefined;
  /** What it has driven so far, `at` last. */
  track: readonly RoverPoint[];
}

const partsOf = (plan: HomePlanShape, place: HomeMapPlace): readonly { id: string; box: Box }[] => (place === "home" ? plan.rooms : (plan.garden?.zones ?? []));
const lengthOf = (points: readonly RoverPoint[]): number =>
  points.reduce((sum, [x, y], i) => (i ? sum + Math.hypot(x - points[i - 1]![0], y - points[i - 1]![1]) : 0), 0);

/** Size of a square in which it can stand or not. */
const CELL = 4;

/** Free ways between any two points, as few corners as possible. */
function createWays(plan: HomePlanShape, place: HomeMapPlace, clearance: number): (from: Point, to: Point) => Point[] {
  const home = homeBounds(plan);
  const [left, top, right, bottom] = place === "garden" && plan.garden ? plan.garden.lot : home;
  const [wide, high] = [Math.ceil((right - left) / CELL), Math.ceil((bottom - top) / CELL)];
  const isFree = (x: number, y: number): boolean => {
    if (x < left || y < top || x > right || y > bottom) return false;
    if (place === "garden") {
      const well = plan.garden?.well;
      return (
        !isIn([home[0] - clearance, home[1] - clearance, home[2] + clearance, home[3] + clearance], x, y) &&
        !(well && Math.hypot(x - well[0], y - well[1]) < 22 + clearance)
      );
    }
    return plan.walls.every(([a, b, c, d]) => {
      const [near, far] = [Math.max(Math.min(a, c), Math.min(x, Math.max(a, c))), Math.max(Math.min(b, d), Math.min(y, Math.max(b, d)))];
      return Math.hypot(x - near, y - far) >= clearance;
    });
  };
  const middle = (n: number): Point => [left + ((n % wide) + 0.5) * CELL, top + (Math.floor(n / wide) + 0.5) * CELL];
  const free = Uint8Array.from({ length: wide * high }, (_, n) => Number(isFree(...middle(n))));
  /** The square of a point, or the nearest one it can stand in. */
  const cellOf = ([x, y]: Point): number => {
    let best = -1;
    let least = Infinity;
    for (let n = 0; n < free.length; n++) {
      if (!free[n]) continue;
      const [u, v] = middle(n);
      const far = (u - x) ** 2 + (v - y) ** 2;
      if (far < least) [best, least] = [n, far];
    }
    return best;
  };
  const isStraight = ([a, b]: Point, [c, d]: Point): boolean => {
    const count = Math.ceil(Math.hypot(c - a, d - b) / (CELL / 2));
    for (let i = 1; i < count; i++) if (!isFree(a + ((c - a) * i) / count, b + ((d - b) * i) / count)) return false;
    return true;
  };

  return (from, to) => {
    if (isStraight(from, to)) return [from, to];
    const [start, end] = [cellOf(from), cellOf(to)];
    if (start < 0 || end < 0) return [from, to];
    // From the end to the start, so the way can be read from the start on.
    const far = new Float64Array(free.length).fill(Infinity);
    const next = new Int32Array(free.length).fill(-1);
    far[end] = 0;
    const [ex, ey] = middle(start);
    const queue: [cost: number, cell: number][] = [[0, end]];
    while (queue.length) {
      const [, cell] = pull(queue);
      if (cell === start) break;
      const [column, row] = [cell % wide, Math.floor(cell / wide)];
      for (let dy = -1; dy <= 1; dy++)
        for (let dx = -1; dx <= 1; dx++) {
          const [x, y] = [column + dx, row + dy];
          if ((!dx && !dy) || x < 0 || y < 0 || x >= wide || y >= high) continue;
          const other = y * wide + x;
          const cost = far[cell]! + CELL * Math.hypot(dx, dy);
          if (!free[other] || cost >= far[other]! - 1e-9) continue;
          far[other] = cost;
          next[other] = cell;
          const [u, v] = middle(other);
          put(queue, [cost + Math.hypot(u - ex, v - ey), other]);
        }
    }
    // No way: a closed room. It goes there all the same, somebody carried it.
    if (far[start] === Infinity) return [from, to];
    const cells: Point[] = [from];
    for (let cell = start; cell !== end; cell = next[cell]!) cells.push(middle(cell));
    cells.push(middle(end), to);
    // As a thread that is pulled tight.
    const way: Point[] = [from];
    for (let i = 0; i < cells.length - 1;) {
      let last = i + 1;
      while (last + 1 < cells.length && isStraight(cells[i]!, cells[last + 1]!)) last++;
      way.push(cells[last]!);
      i = last;
    }
    return way;
  };
}

/* A heap: the nearest square first. */
type Entry = [cost: number, cell: number];
function put(heap: Entry[], entry: Entry): void {
  let i = heap.push(entry) - 1;
  while (i > 0) {
    const up = (i - 1) >> 1;
    if (heap[up]![0] <= entry[0]) break;
    heap[i] = heap[up]!;
    heap[up] = entry;
    i = up;
  }
}
function pull(heap: Entry[]): Entry {
  const [first] = heap;
  const last = heap.pop()!;
  if (heap.length) {
    heap[0] = last;
    for (let i = 0; ;) {
      let least = i;
      for (const child of [2 * i + 1, 2 * i + 2]) if (child < heap.length && heap[child]![0] < heap[least]![0]) least = child;
      if (least === i) break;
      [heap[i], heap[least]] = [heap[least]!, heap[i]!];
      i = least;
    }
  }
  return first!;
}

/** Up and down in a box, from the corner that is nearest. */
function lanesIn([a, b, c, d]: Box, [x, y]: Point, lane: number, inset: number): Point[] {
  const [left, top, right, bottom] = [
    Math.min(a + inset, (a + c) / 2),
    Math.min(b + inset, (b + d) / 2),
    Math.max(c - inset, (a + c) / 2),
    Math.max(d - inset, (b + d) / 2),
  ];
  const count = Math.max(1, Math.round((bottom - top) / lane));
  const isUp = Math.abs(y - bottom) < Math.abs(y - top);
  let isLeft = Math.abs(x - left) < Math.abs(x - right);
  const points: Point[] = [];
  for (let i = 0; i <= count; i++) {
    const at = isUp ? bottom + ((top - bottom) * i) / count : top + ((bottom - top) * i) / count;
    points.push([isLeft ? left : right, at], [isLeft ? right : left, at]);
    isLeft = !isLeft;
  }
  return points;
}

/** From `from` through all parts of `order`, and to `to` in the end. */
export function roverPath(plan: HomePlanShape, options: RoverPathOptions): RoverPath {
  const { place = "home", order, from, to, lane = 15, clearance = 11 } = options;
  const parts = partsOf(plan, place);
  const within = (x: number, y: number): string | undefined => parts.find(({ box }) => isIn(box, x, y))?.id;
  const wayTo = createWays(plan, place, clearance);
  const points: RoverPoint[] = [[...from, false, within(...from)]];
  const go = (goal: Point): void => {
    const [x, y] = points.at(-1)!;
    for (const [u, v] of wayTo([x, y], goal).slice(1)) points.push([u, v, false, within(u, v)]);
  };
  for (const id of order) {
    const part = parts.find((one) => one.id === id);
    if (!part) continue;
    const [x, y] = points.at(-1)!;
    lanesIn(part.box, [x, y], lane, clearance + 2).forEach((point, i) => (i ? points.push([...point, true, id]) : go(point)));
  }
  if (to) go(to);
  return { points, length: lengthOf(points) };
}

/** Where it is after some way. */
export function roverAt({ points }: Pick<RoverPath, "points">, distance: number): RoverMoment {
  const track: RoverPoint[] = [points[0]!];
  let left = Math.max(0, distance);
  for (let i = 1; i < points.length; i++) {
    const [[a, b], [c, d, isWorking, part]] = [points[i - 1]!, points[i]!];
    const long = Math.hypot(c - a, d - b);
    if (long >= left) {
      const share = long ? left / long : 1;
      const at: Point = [a + (c - a) * share, b + (d - b) * share];
      return { at, part, track: [...track, [...at, isWorking, part]] };
    }
    left -= long;
    track.push(points[i]!);
  }
  const [x, y, , part] = points.at(-1)!;
  return { at: [x, y], part, track };
}

/** Ground of some parts, in square units of the plan. */
export const roverArea = (plan: HomePlanShape, place: HomeMapPlace, order: readonly string[]): number =>
  partsOf(plan, place)
    .filter(({ id }) => order.includes(id))
    .reduce((sum, { box: [a, b, c, d] }) => sum + (c - a) * (d - b), 0);
