import type { HomeMapPlace } from "../home-plan/map.ts";
import { homeBounds, isIn, type HomePlanShape, type Point } from "../home-plan/plan.ts";

/** Size of a square in which a robot can stand or not, in units of the plan. */
export const CELL = 4;
/** Radius of the well in a garden, in units of the plan. */
const WELL = 22;

/** A home or a garden in squares, each free or not. */
export interface Grid {
  /** Number of squares side by side. */
  wide: number;
  /** Number of squares from top to bottom. */
  high: number;
  /** For each square 1 when a robot can stand in it. */
  free: Uint8Array;
  /** The middle of a square, in units of the plan. */
  middle(cell: number): Point;
  /** The square of a point, or the nearest one a robot can stand in. -1 when there is none. */
  cellOf(point: Point): number;
  /** Whether nothing stands between two points. */
  isStraight(from: Point, to: Point): boolean;
}

/** Tells whether a robot can stand at a point of the plan. */
type FreeAt = (x: number, y: number) => boolean;

/** A garden is free but for the house and the well in it. */
const freeInGarden = (plan: HomePlanShape, clearance: number): FreeAt => {
  const [left, top, right, bottom] = homeBounds(plan);
  const well = plan.garden?.well;
  return (x, y) =>
    !isIn([left - clearance, top - clearance, right + clearance, bottom + clearance], x, y) &&
    !(well && Math.hypot(x - well[0], y - well[1]) < WELL + clearance);
};

/** A home is free where no wall is near. */
const freeInHome =
  (plan: HomePlanShape, clearance: number): FreeAt =>
  (x, y) =>
    plan.walls.every(([a, b, c, d]) => {
      const nearX = Math.max(Math.min(a, c), Math.min(x, Math.max(a, c)));
      const nearY = Math.max(Math.min(b, d), Math.min(y, Math.max(b, d)));
      return Math.hypot(x - nearX, y - nearY) >= clearance;
    });

/** Divides a home or its garden into squares. `clearance` is the room a robot needs around its middle. */
export function createGrid(plan: HomePlanShape, place: HomeMapPlace, clearance: number): Grid {
  const [left, top, right, bottom] = place === "garden" && plan.garden ? plan.garden.lot : homeBounds(plan);
  const wide = Math.ceil((right - left) / CELL);
  const high = Math.ceil((bottom - top) / CELL);
  const isFreeHere = place === "garden" ? freeInGarden(plan, clearance) : freeInHome(plan, clearance);
  /** Whether a robot can stand at a point, which has to be inside. */
  const isFree: FreeAt = (x, y) => x >= left && y >= top && x <= right && y <= bottom && isFreeHere(x, y);
  /** The middle of a square. */
  const middle = (cell: number): Point => [
    left + ((cell % wide) + 0.5) * CELL,
    top + (Math.floor(cell / wide) + 0.5) * CELL,
  ];
  const free = Uint8Array.from({ length: wide * high }, (_, cell) => Number(isFree(...middle(cell))));

  return {
    wide,
    high,
    free,
    middle,
    cellOf([x, y]) {
      let best = -1;
      let least = Infinity;
      for (let cell = 0; cell < free.length; cell++) {
        if (!free[cell]) continue;
        const [u, v] = middle(cell);
        const distance = (u - x) ** 2 + (v - y) ** 2;
        if (distance < least) [best, least] = [cell, distance];
      }
      return best;
    },
    isStraight([a, b], [c, d]) {
      const count = Math.ceil(Math.hypot(c - a, d - b) / (CELL / 2));
      for (let i = 1; i < count; i++)
        if (!isFree(a + ((c - a) * i) / count, b + ((d - b) * i) / count)) return false;
      return true;
    },
  } satisfies Grid;
}
