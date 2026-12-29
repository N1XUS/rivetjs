import { outsideOf } from "@rivetjs/cdk/home-plan";
import type { HomeFurniture, HomePlanShape, Line } from "@rivetjs/cdk/home-plan";
import type { JSX } from "@rivetjs/runtime/jsx-runtime";

import { roundRect, sidePath } from "./pen.ts";
import type { HomeMapPen } from "./pen.ts";
import { MAP_SLOTS } from "./slots.ts";
import { standAt } from "./standing.ts";
import type { Standing } from "./standing.ts";

/** Walls and furniture are lower than in `HomePlan`, as on the canvas. */
const LOW = 0.62;
/** Glass begins at this height. */
const SILL = 11;
/** Half of how thick a wall is, in units. */
const HALF = 2;

/** Which way a line runs: from left to right, not from back to front. */
const isLevel = (line: Line): boolean => line[1] === line[3];

/** Where a line starts and ends along the way it runs, the smaller number first. */
const spanOf = (line: Line): [start: number, end: number] => {
  const [from, to] = isLevel(line) ? [line[0], line[2]] : [line[1], line[3]];
  return [Math.min(from, to), Math.max(from, to)];
};

/** The parts of a wall between its doors. */
function wallParts(plan: HomePlanShape, wall: Line): Line[] {
  const isFlat = isLevel(wall);
  const across = isFlat ? wall[1] : wall[0];
  const [from, to] = spanOf(wall);
  const holes = (plan.doors ?? [])
    .filter(({ line }) => isLevel(line) === isFlat && (isFlat ? line[1] : line[0]) === across)
    .map(({ line }) => spanOf(line))
    .filter(([open, close]) => close > from && open < to)
    .sort((one, other) => one[0] - other[0]);
  const parts: Line[] = [];
  let start = from;
  for (const [open, close] of [...holes, [to, to] as const]) {
    if (open > start) parts.push(isFlat ? [start, across, open, across] : [across, start, across, open]);
    start = Math.max(start, close);
  }
  return parts;
}

/** How high a wall stands. Those at the front are low, so that the rooms behind them are seen. */
function heightOf(edge: -1 | 0 | 1, isFlat: boolean): number {
  if (edge === 0) return LOW * 29;
  const isBehind = isFlat ? edge < 0 : edge > 0;
  if (isBehind) return LOW * 42;
  return LOW * (edge > 0 ? 6 : 14);
}

/** Whether a window lies in this part of a wall. */
const isWindowIn = ([a, b, c, d]: Line, pane: Line): boolean => {
  const [p, q, r, t] = pane;
  return b === d ? q === t && q === b && p >= a && r <= c : p === r && p === a && q >= b && t <= d;
};

/** Every part of every wall, with its windows. */
export function standingWalls(plan: HomePlanShape, pen: HomeMapPen): Standing[] {
  const windows = [...(plan.windows ?? []), ...(plan.blinds ?? []).flatMap((blind) => blind.windows)];
  return plan.walls
    .flatMap((wall) => wallParts(plan, wall))
    .map((line) => {
      const [x, y] = [(line[0] + line[2]) / 2, (line[1] + line[3]) / 2];
      const edge = outsideOf(plan, x, y, isLevel(line));
      const height = heightOf(edge, isLevel(line));
      const hasGlass = height > SILL && edge !== 0;
      const panes = hasGlass ? windows.filter((pane) => isWindowIn(line, pane)) : [];
      return standAt(x, y, () => <Wall pen={pen} line={line} height={height} panes={panes} />);
    });
}

/** Props of one part of a wall. */
interface WallProps {
  /** Finds the places in the picture. */
  pen: HomeMapPen;
  /** The middle line of this part. */
  line: Line;
  /** How high it stands, in units of the plan. */
  height: number;
  /** The windows in it that are high enough to be seen. */
  panes: readonly Line[];
}

/** The two sides of a wall that are seen, its windows and its top. */
const Wall = ({ pen, line, height: z, panes }: WallProps): JSX.Element => {
  const [left, back] = [Math.min(line[0], line[2]) - HALF, Math.min(line[1], line[3]) - HALF];
  const [right, front] = [Math.max(line[0], line[2]) + HALF, Math.max(line[1], line[3]) + HALF];
  /** The part of the front side between two places. */
  const frontSide = (from: number, to: number, low: number): string =>
    sidePath(pen, [
      [from, front, low],
      [to, front, low],
      [to, front, z],
      [from, front, z],
    ]);
  /** The part of the left side between two places. */
  const leftSide = (from: number, to: number, low: number): string =>
    sidePath(pen, [
      [left, from, low],
      [left, to, low],
      [left, to, z],
      [left, from, z],
    ]);
  return (
    <>
      <path class={MAP_SLOTS.wall()} d={`${frontSide(left, right, 0)}${leftSide(back, front, 0)}`} />
      {panes.map(([a, b, c, d]) => (
        <path class={MAP_SLOTS.glass()} d={isLevel(line) ? frontSide(a, c, SILL) : leftSide(b, d, SILL)} />
      ))}
      <path
        class={MAP_SLOTS.cap()}
        d={sidePath(pen, [
          [left, back, z],
          [right, back, z],
          [right, front, z],
          [left, front, z],
        ])}
      />
    </>
  );
};

/** Every piece of furniture, also what lies on another one. */
export const standingFurniture = (plan: HomePlanShape, pen: HomeMapPen): Standing[] =>
  (plan.furniture ?? []).map((piece) => {
    const [a, b, c, d] = piece.box;
    return standAt((a + c) / 2, (b + d) / 2, () => <Block pen={pen} piece={piece} />);
  });

/** Props of one piece of furniture. */
interface BlockProps {
  /** Finds the places in the picture. */
  pen: HomeMapPen;
  /** The piece as the plan has it. */
  piece: HomeFurniture;
}

/** A low block: its ground, half its height and its top. */
const Block = ({ pen, piece }: BlockProps): JSX.Element => {
  const { box, height, corner = 4 } = piece;
  return (
    <>
      <rect class={MAP_SLOTS.side()} transform={pen.flat()} {...roundRect(box, corner)} />
      <rect class={MAP_SLOTS.side()} transform={pen.flat((height * LOW) / 2)} {...roundRect(box, corner)} />
      <rect class={MAP_SLOTS.body()} transform={pen.flat(height * LOW)} {...roundRect(box, corner)} />
    </>
  );
};
