import type { HomeMapPlace } from "../home-plan/map.ts";
import { isIn, type Box, type HomePlanShape, type Point } from "../home-plan/plan.ts";
import { lanesIn } from "./lanes.ts";
import { distancesOf, type RoverPoint } from "./track.ts";
import { createWays } from "./ways.ts";

/** What a robot is asked to do, for an estimate of its way. */
export interface RoverPathOptions {
  /** Whether it works in the home or in its garden. @default "home" */
  place?: HomeMapPlace;
  /** Rooms or zones, in the order they are done. */
  order: readonly string[];
  /** Where it starts, in units of the plan. */
  from: Point;
  /** Where it goes in the end: its dock. */
  to?: Point;
  /** Between two lanes, in units of the plan. @default 15 */
  lane?: number;
  /** Between the middle of the robot and a wall. @default 11 */
  clearance?: number;
}

/** The whole way of a robot. */
export interface RoverPath {
  /** Its corners, in the order of time. */
  points: readonly RoverPoint[];
  /** How long it is, in units of the plan. */
  length: number;
}

/** A robot after some of its way. */
export interface RoverMoment {
  /** Where it is, in units of the plan. */
  at: Point;
  /** The room or the zone it is in. */
  part: string | undefined;
  /** What it has driven so far, `at` last. */
  track: readonly RoverPoint[];
}

/** A room of the home or a zone of the garden. */
interface Part {
  /** The name `order` uses for it. */
  id: string;
  /** Its ground, in units of the plan. */
  box: Box;
}

/** All rooms of a home, or all zones of its garden. */
const partsOf = (plan: HomePlanShape, place: HomeMapPlace): readonly Part[] =>
  place === "home" ? plan.rooms : (plan.garden?.zones ?? []);

/** From `from` through all parts of `order`, and to `to` in the end. For an estimate or a demo: a real robot reports where it is. */
export function roverPath(plan: HomePlanShape, options: RoverPathOptions): RoverPath {
  const { place = "home", order, from, to, lane = 15, clearance = 11 } = options;
  const parts = partsOf(plan, place);
  const wayTo = createWays(plan, place, clearance);
  /** The room or zone at a point. */
  const partAt = (x: number, y: number): string | undefined => parts.find(({ box }) => isIn(box, x, y))?.id;
  const points: RoverPoint[] = [[...from, false, partAt(...from)]];
  /** Where the way ends so far. */
  const end = (): Point => {
    const [x, y] = points.at(-1)!;
    return [x, y];
  };
  /** Drives to a point without working. */
  const go = (goal: Point): void => {
    for (const [x, y] of wayTo(end(), goal).slice(1)) points.push([x, y, false, partAt(x, y)]);
  };
  for (const id of order) {
    const part = parts.find((one) => one.id === id);
    if (!part) continue;
    const [first, ...lanes] = lanesIn(part.box, end(), { lane, inset: clearance + 2 });
    go(first!);
    for (const point of lanes) points.push([...point, true, id]);
  }
  if (to) go(to);
  return { points, length: distancesOf(points).at(-1)! };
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
