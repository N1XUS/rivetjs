import { mix } from "../numbers.ts";
import { isLevel, middleOf, outsideOf, spanOf, WALL } from "../plan.ts";
import type { Box, HomePlanShape, Line, Point } from "../plan.ts";
import type { Reach } from "./lamp-masks.ts";
import { roomsNear } from "./things.ts";
import type { WallSide } from "./things.ts";

/** About how long one piece of a wall is, in units. */
const PIECE = 8;
/** How far from the middle of a wall its light is read, in units. */
const BESIDE = 4;

/** A window with the id of the blind in front of it, `""` for one without. */
export interface PlanWindow {
  /** The part of a wall that is glass. */
  readonly line: Line;
  /** Id of the blind, empty for a window without one. */
  readonly blind: string;
}

/**
 * A short piece of a wall. Walls are cut, so that each piece has its own light on both sides and can be sorted from back to front.
 */
export interface WallPiece extends WallSide {
  /** The middle line of this piece. */
  readonly line: Line;
  /** The middle of the piece, where its height is worked out. */
  readonly middle: Point;
  /** Corners on the floor, clockwise from the back left one. */
  readonly corners: readonly [Point, Point, Point, Point];
  /** The ground it stands on, a little narrower than the wall. */
  readonly ground: Box;
  /** Ids of the rooms on both sides. */
  readonly rooms: readonly string[];
  /** The window this piece is a part of. */
  readonly window: PlanWindow | undefined;
  /** Light at both ends of the side that looks up or left. */
  readonly low: readonly [Reach, Reach];
  /** Light at both ends of the side that looks down or right. */
  readonly high: readonly [Reach, Reach];
}

/** A long part of an outer wall, for the edge of the floor below it. */
export interface Rim extends WallSide {
  /** The middle line of this part of the wall. */
  line: Line;
}

/** All windows of a plan, with a blind or without. */
export const windowsOf = (plan: HomePlanShape): readonly PlanWindow[] => [
  ...(plan.windows ?? []).map((line) => ({ line, blind: "" })),
  ...(plan.blinds ?? []).flatMap((blind) => blind.windows.map((line) => ({ line, blind: blind.id }))),
];

/** All walls of a plan, ready to be drawn. */
interface CutWalls {
  /** All pieces that stand, wall or window. There are none where a door is. */
  readonly pieces: WallPiece[];
  /** The outer walls without any cuts, for the edge of the slab. */
  readonly rims: Rim[];
}

/** Cuts all walls of a plan at doors and windows and in between, and finds the parts that are outer ones. */
export function cutWalls(plan: HomePlanShape, reach: LightReach): CutWalls {
  const cut: CutWalls = { pieces: [], rims: [] };
  const windows = windowsOf(plan);
  for (const wall of plan.walls) cutWall(plan, wall, windows, (part) => addPart(plan, reach, cut, part));
  return cut;
}

/** The light a point of the floor can get from every lamp. */
type LightReach = (x: number, y: number) => Reach;

/** A short part of a wall, before it is known what stands there. */
interface WallPart {
  /** The middle line of this part. */
  readonly line: Line;
  /** Whether the wall runs from left to right. */
  readonly isFlat: boolean;
  /** Whether a door is here, so nothing stands. */
  readonly isDoor: boolean;
  /** The window this part belongs to. */
  readonly window: PlanWindow | undefined;
  /** Added at both ends: walls meet in corners. */
  readonly ends: readonly [number, number];
}

/** Cuts one wall at its doors and windows, then into short parts, and hands them on from one end to the other. */
function cutWall(
  plan: HomePlanShape,
  wall: Line,
  windows: readonly PlanWindow[],
  add: (part: WallPart) => void,
): void {
  const isFlat = isLevel(wall);
  const across = isFlat ? wall[1] : wall[0];
  const [start, end] = spanOf(wall);
  /** Tells whether a door or a window lies on this wall. */
  const isOnWall = (line: Line): boolean => {
    const [from, to] = spanOf(line);
    return isLevel(line) === isFlat && (isFlat ? line[1] : line[0]) === across && from < end && to > start;
  };
  const holes = (plan.doors ?? []).filter(({ line }) => isOnWall(line)).map(({ line }) => spanOf(line));
  const glazed = windows.filter(({ line }) => isOnWall(line));
  const cuts = [start, end, ...holes.flat(), ...glazed.flatMap(({ line }) => spanOf(line))];
  for (const [from, to] of partsBetween(cuts, start, end)) {
    const half = (from + to) / 2;
    const isDoor = holes.some(([a, b]) => half > a && half < b);
    const window = glazed.find(({ line }) => half > spanOf(line)[0] && half < spanOf(line)[1]);
    const count = Math.max(1, Math.round((to - from) / PIECE));
    for (let n = 0; n < count; n++) {
      const [p, q] = [mix(from, to, n / count), mix(from, to, (n + 1) / count)];
      const line: Line = isFlat ? [p, across, q, across] : [across, p, across, q];
      add({ line, isFlat, isDoor, window, ends: [p === start ? WALL : 0.5, q === end ? WALL : 0.5] });
    }
  }
}

/** Adds a part to the rims when nothing of the home is on one side of it, and to the pieces unless it is a door. */
function addPart(plan: HomePlanShape, reach: LightReach, { pieces, rims }: CutWalls, part: WallPart): void {
  const { line, isFlat, isDoor } = part;
  const edge = outsideOf(plan, ...middleOf(line), isFlat);
  if (edge) growRims(rims, { line, isFlat, edge });
  if (!isDoor) pieces.push(createPiece(plan, reach, part, edge));
}

/** The parts of a wall between all places where it is cut. */
function partsBetween(cuts: readonly number[], start: number, end: number): [from: number, to: number][] {
  const sorted = cuts.filter((at) => at >= start && at <= end).sort((a, b) => a - b);
  return sorted
    .slice(1)
    .map((to, i): [number, number] => [sorted[i]!, to])
    .filter(([from, to]) => to - from >= 0.01);
}

/** Makes the last rim longer when this one goes on from there, else adds it as a new one. */
function growRims(rims: Rim[], next: Rim): void {
  const last = rims[rims.length - 1];
  const [a, b] = next.line;
  const goesOn =
    last &&
    last.edge === next.edge &&
    last.isFlat === next.isFlat &&
    last.line[2] === a &&
    last.line[3] === b;
  if (goesOn) last.line = [last.line[0], last.line[1], next.line[2], next.line[3]];
  else rims.push(next);
}

/** Works out all that stays the same about a piece of a wall. */
function createPiece(
  plan: HomePlanShape,
  reach: LightReach,
  part: WallPart,
  edge: WallSide["edge"],
): WallPiece {
  const { line, isFlat, window, ends } = part;
  const [x0, y0, x1, y1] = line;
  const middle = middleOf(line);
  /** Reads the light at both ends, on one side of the wall. */
  const lightBeside = (side: number): readonly [Reach, Reach] =>
    isFlat ? [reach(x0, y0 + side), reach(x1, y1 + side)] : [reach(x0 + side, y0), reach(x1 + side, y1)];
  const [left, top, right, bottom] = isFlat
    ? [x0 - ends[0], y0 - WALL, x1 + ends[1], y0 + WALL]
    : [x0 - WALL, y0 - ends[0], x0 + WALL, y1 + ends[1]];
  return {
    line,
    middle,
    isFlat,
    edge,
    window,
    corners: [
      [left, top],
      [right, top],
      [right, bottom],
      [left, bottom],
    ],
    ground: isFlat ? [x0, y0 - 1.9, x1, y0 + 1.9] : [x0 - 1.9, y0, x0 + 1.9, y1],
    rooms: roomsNear(plan, ...middle, 3),
    low: lightBeside(-BESIDE),
    high: lightBeside(BESIDE),
  };
}
