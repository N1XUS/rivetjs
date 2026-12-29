import type { HomeMapPlace } from "../home-plan/map.ts";
import type { HomePlanShape, Point } from "../home-plan/plan.ts";
import { CELL, createGrid, type Grid } from "./grid.ts";
import { pull, put, type Heap } from "./heap.ts";

/** The eight squares around one. */
const AROUND = [-1, 0, 1].flatMap((dy) =>
  [-1, 0, 1].filter((dx) => dx || dy).map((dx) => ({ dx, dy, length: CELL * Math.hypot(dx, dy) })),
);

/** Looks for the shortest way between two squares. Returns for each square the next one on the way, or nothing when there is no way. */
function search(grid: Grid, start: number, end: number): Int32Array | undefined {
  const { free, high, middle, wide } = grid;
  // From the end to the start, so the way can be read from the start on.
  const far = new Float64Array(free.length).fill(Infinity);
  const next = new Int32Array(free.length).fill(-1);
  far[end] = 0;
  const [goalX, goalY] = middle(start);
  const queue: Heap = [[0, end]];

  /** Looks at the squares around one, and remembers those that are nearer over it. */
  const spread = (cell: number): void => {
    const [column, row] = [cell % wide, Math.floor(cell / wide)];
    for (const { dx, dy, length } of AROUND) {
      const [x, y] = [column + dx, row + dy];
      if (x < 0 || y < 0 || x >= wide || y >= high) continue;
      const other = y * wide + x;
      const cost = far[cell]! + length;
      if (!free[other] || cost >= far[other]! - 1e-9) continue;
      far[other] = cost;
      next[other] = cell;
      const [u, v] = middle(other);
      put(queue, [cost + Math.hypot(u - goalX, v - goalY), other]);
    }
  };

  while (queue.length) {
    const [, cell] = pull(queue);
    if (cell === start) break;
    spread(cell);
  }
  return far[start] === Infinity ? undefined : next;
}

/** Leaves out every point that is not a corner, as a thread that is pulled tight. */
const tighten = (points: readonly Point[], isStraight: Grid["isStraight"]): Point[] => {
  const way: Point[] = [points[0]!];
  for (let i = 0; i < points.length - 1;) {
    let last = i + 1;
    while (last + 1 < points.length && isStraight(points[i]!, points[last + 1]!)) last++;
    way.push(points[last]!);
    i = last;
  }
  return way;
};

/** Finds free ways between any two points of a home or a garden, with as few corners as possible. */
export function createWays(
  plan: HomePlanShape,
  place: HomeMapPlace,
  clearance: number,
): (from: Point, to: Point) => Point[] {
  const grid = createGrid(plan, place, clearance);
  return (from, to) => {
    if (grid.isStraight(from, to)) return [from, to];
    const [start, end] = [grid.cellOf(from), grid.cellOf(to)];
    const next = start < 0 || end < 0 ? undefined : search(grid, start, end);
    // No way: a closed room. It goes there all the same, somebody carried it.
    if (!next) return [from, to];
    const points: Point[] = [from];
    for (let cell = start; cell !== end; cell = next[cell]!) points.push(grid.middle(cell));
    points.push(grid.middle(end), to);
    return tighten(points, grid.isStraight);
  };
}
