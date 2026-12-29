import { clamp } from "../gestures/utils.ts";
import { homeBounds, isLevel, middleOf, outsideOf, roomAt, roomOf, spanOf, WALL } from "./plan.ts";
import type { HomeLamp, HomePlanShape, HomeRoom, Line, Point } from "./plan.ts";

/** How far the sun reaches into a room through an open window, in units. */
const SUN = 92;

/** How light gets weaker on its way: place from 0 to 1, strength. */
export const LIGHT_FALL: readonly (readonly [place: number, strength: number])[] = [
  [0, 1],
  [0.25, 0.86],
  [0.5, 0.55],
  [0.75, 0.22],
  [1, 0],
];

/** Corners of the shape that light from a point fills: rays to every end of a wall, each as far as the nearest wall. */
export function lightShape(walls: readonly Line[], x: number, y: number): Point[] {
  const angles: number[] = [];
  for (const [a, b, c, d] of walls) {
    for (const angle of [Math.atan2(b - y, a - x), Math.atan2(d - y, c - x)]) {
      angles.push(angle - 1e-4, angle, angle + 1e-4);
    }
  }
  angles.sort((a, b) => a - b);
  return angles.map((angle) => {
    const [dx, dy] = [Math.cos(angle), Math.sin(angle)];
    const way = wayToWall(walls, [x, y], [dx, dy]);
    return [x + dx * way, y + dy * way] as const;
  });
}

/** How far a ray goes from a point until it meets a wall. */
function wayToWall(walls: readonly Line[], [x, y]: Point, [dx, dy]: Point): number {
  let way = 1e4;
  for (const [a, b, c, d] of walls) {
    const [ex, ey] = [c - a, d - b];
    const cross = dx * ey - dy * ex;
    if (Math.abs(cross) < 1e-9) continue;
    const along = ((a - x) * ey - (b - y) * ex) / cross;
    const share = ((a - x) * dy - (b - y) * dx) / cross;
    if (along > 0 && along < way && share >= -1e-6 && share <= 1 + 1e-6) way = along;
  }
  return way;
}

/** Points inside a lamp, side by side: together they stand for one lamp with a size, which makes soft edges. */
export function lampPoints(plan: HomePlanShape, lamp: HomeLamp, count: number): Point[] {
  const [x, y] = lamp.at;
  const [a, b, c, d] = roomAt(plan, x, y)?.box ?? homeBounds(plan);
  return Array.from({ length: count }, (_, n) => {
    const turn = n * 2.4;
    const away = count > 1 ? 6 * Math.sqrt(n / (count - 1)) : 0;
    return [
      clamp(x + Math.cos(turn) * away, a + WALL, c - WALL),
      clamp(y + Math.sin(turn) * away, b + WALL, d - WALL),
    ] as const;
  });
}

/** The light of the sun on the floor of one room. */
interface SunShape {
  /** The room the light falls into and never leaves. */
  room: HomeRoom;
  /** The four corners of the light, the window first. */
  points: readonly Point[];
  /** Where the light is strongest: at the window. */
  from: Point;
  /** Where the light ends, straight into the room. */
  to: Point;
}

/** Sunlight on the floor. The sun stands top left; the lower the blind hangs, the shorter the light. */
export function sunShape(plan: HomePlanShape, window: Line, open: number): SunShape | undefined {
  const isFlat = isLevel(window);
  const [x, y] = middleOf(window);
  const room = roomOf(plan, window);
  if (open <= 0.01 || !room || outsideOf(plan, x, y, isFlat) !== -1) return undefined;
  const side = 0.55 * SUN * open;
  const deep = 0.84 * SUN * open;
  const [p, q] = spanOf(window);
  if (isFlat) {
    const points: Point[] = [
      [p, y],
      [q, y],
      [q + side, y + deep],
      [p + side, y + deep],
    ];
    return { room, points, from: [0, y], to: [0, y + deep] };
  }
  const points: Point[] = [
    [x, p],
    [x, q],
    [x + deep, q + side],
    [x + deep, p + side],
  ];
  return { room, points, from: [x, 0], to: [x + deep, 0] };
}

/** The part of a window that is open: a blind closes it from its first end. */
export const openPart = ([a, b, c, d]: Line, open: number): Line => [
  c + (a - c) * open,
  d + (b - d) * open,
  c,
  d,
];
