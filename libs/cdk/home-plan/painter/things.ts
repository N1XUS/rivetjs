import type { Box, HomeFurniture, HomePlanShape } from "../plan.ts";
import { isIn } from "../plan.ts";
import type { Camera } from "./camera.ts";

/** Which way a wall runs and on which side of it nothing of the home is. */
export interface WallSide {
  /** Whether the wall runs from left to right. */
  readonly isFlat: boolean;
  /** `-1`: outside is behind or left of the wall. `1`: in front or right. `0`: rooms on both sides. */
  readonly edge: -1 | 0 | 1;
}

/** Something that stands: a piece of a wall, a door, furniture, a lamp, or a thing somebody else draws. */
export interface Thing {
  /** Ids of the rooms it belongs to. */
  readonly rooms: readonly string[];
  /** The ground it stands on, to find out who hides whom. */
  readonly ground: Box;
  /** Set for a piece of a wall, which finds its own strength and may be in front of everything. */
  readonly wall?: WallSide;
  /** Draws the thing with the strength the pen has. */
  draw(): void;
}

/** Whether a wall is an outer one that stands between you and the rooms. */
export const isInFront = ({ edge, isFlat }: WallSide, { cos, sin }: Camera): boolean =>
  edge * (isFlat ? cos : sin) > 0;

/** Ids of the rooms around a point, also of those that are only `slack` away. */
export const roomsNear = (plan: HomePlanShape, x: number, y: number, slack: number): string[] =>
  plan.rooms.filter((room) => isIn(room.box, x, y, slack)).map((room) => room.id);

/** Height of the furniture that something at this point lies on, 0 for the floor. */
export const topUnder = (furniture: readonly HomeFurniture[], x: number, y: number): number =>
  Math.max(
    0,
    ...furniture.filter((piece) => !piece.isOnTop && isIn(piece.box, x, y)).map((piece) => piece.height),
  );
