import { homeBounds, isIn } from "../plan.ts";
import type { Box, HomePlanShape, Point } from "../plan.ts";

/** What a map shows: only the home, or the whole ground with it. */
export type HomeMapPlace = "home" | "garden";

/** How far the map is turned, in degrees. */
export const YAW = -18;
const COS = Math.cos((YAW * Math.PI) / 180);
const SIN = Math.sin((YAW * Math.PI) / 180);
/** How much of the ground is seen from top to bottom. */
export const FLAT = 0.66;
/** How much of a height is seen. */
const UP = Math.sqrt(1 - FLAT * FLAT);
/** Walls are low, so that the rooms behind them can be seen. */
export const TALLNESS = 0.62;
const WALL_TOP = 42 * TALLNESS;

/** A matrix for an SVG group or a CSS transform: what is inside lies on the ground, in units of the plan. */
export const HOME_MAP_MATRIX: readonly [number, number, number, number, number, number] = [
  COS,
  SIN * FLAT,
  -SIN,
  COS * FLAT,
  0,
  0,
];
/** How far up a height of one unit is seen. */
export const HOME_MAP_UP: number = UP;

/** Which part of the plan a map shows. */
export interface HomeMapView {
  /** The point of the plan in the middle, from left to right. */
  x: number;
  /** The point of the plan in the middle, from back to front. */
  y: number;
  /** How wide the picture is at one pixel per unit. */
  width: number;
  /** How high the picture is at one pixel per unit. */
  height: number;
}

/** Where a point of the plan is seen, at one pixel per unit. */
export const lay = (x: number, y: number, z = 0): [number, number] => [
  x * COS - y * SIN,
  (x * SIN + y * COS) * FLAT - z * UP,
];

/** The point of the ground that is seen at a place: the way back from `lay`. */
export const unlay = (u: number, v: number): [number, number] => {
  const deep = v / FLAT;
  return [u * COS + deep * SIN, deep * COS - u * SIN];
};

/** Pixels per unit, so that a view fits into a picture. */
export const fitView = (view: HomeMapView, width: number, height: number): number =>
  Math.min(width / view.width, height / view.height);

/** Something that must be seen: a point of the plan with its height, and how far it reaches around that. */
type Seen = readonly [x: number, y: number, z: number, size?: number];

/** The corners of a box at one height. */
const cornersAt = ([a, b, c, d]: Box, z: number): Seen[] => [
  [a, b, z],
  [a, d, z],
  [c, b, z],
  [c, d, z],
];

/** Everything that must be seen of the home. The walls at the front are low. */
function edgesOfHome(plan: HomePlanShape): Seen[] {
  const bounds = homeBounds(plan);
  const [a, b, c, d] = bounds;
  return [...cornersAt(bounds, -6), [a, b, WALL_TOP], [c, b, WALL_TOP], [c, d, 4]];
}

/** Everything that must be seen of the garden: the ground with its side, and the crowns of the trees. */
function edgesOfGarden({ garden }: HomePlanShape): Seen[] {
  if (!garden) return [];
  const crowns = (garden.trees ?? []).map(({ at, size }): Seen => [...at, size * 1.55, size]);
  return [...cornersAt(garden.lot, 0), ...cornersAt(garden.lot, -9), ...crowns];
}

/** What is seen of a plan: everything that belongs to the place, with all that stands on it. */
export function homeMapView(plan: HomePlanShape, place: HomeMapPlace): HomeMapView {
  let [left, top, right, bottom] = [Infinity, Infinity, -Infinity, -Infinity];
  for (const [x, y, z, size = 0] of [
    ...edgesOfHome(plan),
    ...(place === "garden" ? edgesOfGarden(plan) : []),
  ]) {
    const [u, v] = lay(x, y, z);
    left = Math.min(left, u - size);
    top = Math.min(top, v - size);
    right = Math.max(right, u + size);
    bottom = Math.max(bottom, v + size);
  }
  const [x, y] = unlay((left + right) / 2, (top + bottom) / 2);
  return { x, y, width: right - left + 4, height: bottom - top + 4 };
}

/** The wider and the taller of the views a map goes between: its picture has this shape. */
export const homeMapShape = (plan: HomePlanShape, places: readonly HomeMapPlace[]): number =>
  Math.min(...places.map((place) => homeMapView(plan, place)).map(({ width, height }) => width / height));

/** Where a point is in a picture of the shape `aspect` (width divided by height), as shares of its width and height. */
export function homeMapPoint(
  plan: HomePlanShape,
  place: HomeMapPlace,
  aspect: number,
  x: number,
  y: number,
  z = 0,
): Point {
  const view = homeMapView(plan, place);
  const scale = fitView(view, aspect, 1);
  const [u, v] = lay(x - view.x, y - view.y, z);
  return [0.5 + (u * scale) / aspect, 0.5 + v * scale];
}

/** The room or the zone at a point. The home stands on its garden. */
export function homeMapPart(
  plan: HomePlanShape,
  place: HomeMapPlace,
  x: number,
  y: number,
): string | undefined {
  const parts = place === "home" ? plan.rooms : (plan.garden?.zones ?? []);
  return parts.find(({ box }) => isIn(box, x, y))?.id;
}
