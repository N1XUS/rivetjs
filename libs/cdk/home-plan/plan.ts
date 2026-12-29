/** A place in units of your own, for example 1 = 3 cm. x grows to the right, y towards the viewer. */
export type Point = readonly [x: number, y: number];
/** A rectangle on the floor, from its back left corner to its front right one. */
export type Box = readonly [left: number, top: number, right: number, bottom: number];
/** A line on the floor, straight along x or y. */
export type Line = readonly [x0: number, y0: number, x1: number, y1: number];

/* The plan as data ------------------------------------------------------------------------------- */

/** One room of a plan. Rooms are rectangles; the home itself may have any outline. */
export interface HomeRoom {
  /** Names the room for the app. No two rooms of a home may share it. */
  id: string;
  /** The name people see on the room. */
  name: string;
  /** The ground of the room, to the middle of its walls. */
  box: Box;
  /** Where the name stands in the flat plan. By default in the corner. */
  labelAt?: Point;
}

/** A lamp that lights the floor, the walls and the furniture around it. */
export interface HomeLamp {
  /** Names the lamp in `states`. No two devices of a home may share it. */
  id: string;
  /** The name a screen reader says. */
  name: string;
  /** Where the lamp is, seen from above. */
  at: Point;
  /** How far its light goes, in units of the plan. */
  reach: number;
  /** How high the lamp is and what it hangs on or stands on. @default "ceiling" */
  kind?: "ceiling" | "pendant" | "floor" | "desk";
}

/** A blind that keeps the sun out. */
export interface HomeBlind {
  /** Names the blind in `states`. No two devices of a home may share it. */
  id: string;
  /** The name a screen reader says. */
  name: string;
  /** The parts of walls that are its windows. One blind may hang in several. */
  windows: readonly Line[];
}

/** A door that can be open or closed. */
export interface HomeDoor {
  /** Names the door in `states`. No two devices of a home may share it. */
  id: string;
  /** The name a screen reader says. */
  name: string;
  /** Lies on a wall. The door turns around the first end and opens into the room. */
  line: Line;
}

/** A piece of furniture, drawn as a block with round corners. */
export interface HomeFurniture {
  /** The ground it stands on. */
  box: Box;
  /** How high it is, from the floor to its top. */
  height: number;
  /** How round its corners are, in units. @default 4 */
  corner?: number;
  /** Lies on another piece: a cushion, the back of a sofa. The flat plan leaves it out. */
  isOnTop?: boolean;
  /** Lighter (above 1) or darker than the rest. @default 1 */
  shade?: number;
}

/** A home on one floor as plain data. A plan is never changed in place: another plan is another object. */
export interface HomePlanShape {
  /** All rooms, in the order a keyboard goes through them. */
  rooms: readonly HomeRoom[];
  /** Middle lines of the walls. A gap is an open passage; doors and windows lie on a wall that goes on. */
  walls: readonly Line[];
  /** The parts of walls that are windows without a blind. */
  windows?: readonly Line[];
  /** Blinds, each with the windows it hangs in. */
  blinds?: readonly HomeBlind[];
  /** Doors that can be open or closed. */
  doors?: readonly HomeDoor[];
  /** Lamps that light the home. */
  lamps?: readonly HomeLamp[];
  /** Furniture, which hides what is behind it. */
  furniture?: readonly HomeFurniture[];
  /** What is around the home. `HomePlan` leaves it out; `RoverMap` and `WateringZones` draw it. */
  garden?: GardenShape;
}

/** One floor of a house: a plan with a name. */
export interface HomeFloor extends HomePlanShape {
  /** Names the floor for the app. No two floors of a house may share it. */
  id: string;
  /** The name people see, such as "First floor". */
  name: string;
  /** One or two letters for its button. @default the first letter of the name */
  short?: string;
}

/** Stairs between two floors of a house. */
export interface HomeStairs {
  /** Where they stand. The place is the same on both floors. */
  box: Box;
  /** Id of the floor they stand on. They lead to the next one. */
  from: string;
  /** Ids of the rooms at both ends. */
  rooms: readonly [lower: string, upper: string];
  /** The side they go up to. @default "top" */
  to?: "top" | "right" | "bottom" | "left";
}

/**
 * Several floors in the same units: what lies above each other has the same x and y. Ids of rooms and devices are unique in the whole
 * house.
 */
export interface HomeHouse {
  /** All floors, the lowest one first. */
  floors: readonly HomeFloor[];
  /** Stairs that lead from one floor to the next. */
  stairs?: readonly HomeStairs[];
}

/** A part of the garden that is watered on its own. */
export interface GardenZone {
  /** Names the zone for the app. No two zones may share it. */
  id: string;
  /** The name people see on the zone. */
  name: string;
  /** The ground of the zone. */
  box: Box;
  /** What grows there. A lawn is sprayed; beds and trees are watered drop by drop. @default "lawn" */
  kind?: "lawn" | "bed" | "trees";
  /** Where water comes out and how far it goes. Worked out from the size of the zone when it is not given. */
  heads?: readonly GardenHead[];
}
/** A place where water comes out, and how far it goes in units. */
export type GardenHead = readonly [x: number, y: number, reach: number];

/** A tree or a bush in the garden. */
export interface GardenPlant {
  /** The middle of its trunk. */
  at: Point;
  /** Half the width of its crown, in units. */
  size: number;
}

/** What is around the home. */
export interface GardenShape {
  /** The whole ground, with the home on it. */
  lot: Box;
  /** The parts of the garden that are watered. */
  zones: readonly GardenZone[];
  /** Trees, which are higher than a person. */
  trees?: readonly GardenPlant[];
  /** Bushes, which are close to the ground. */
  bushes?: readonly GardenPlant[];
  /** Where the pump takes its water. */
  well?: Point;
}

/* Questions about it ----------------------------------------------------------------------------- */

/** Half of how thick a wall is, in units. */
export const WALL = 2;
/** Free space around the whole home, in units. */
const AROUND = 38;
/** Free space around one open room, in units. */
const AROUND_ROOM = 26;

/** Whether a point is in a box, or not farther from it than `slack`. */
export const isIn = ([a, b, c, d]: Box, x: number, y: number, slack = 0): boolean =>
  x >= a - slack && x <= c + slack && y >= b - slack && y <= d + slack;

/** The middle of a box or of a line. */
export const middleOf = ([a, b, c, d]: Box | Line): Point => [(a + c) / 2, (b + d) / 2];

/** The room around a point, nothing for a point outside of all rooms. */
export const roomAt = (plan: HomePlanShape, x: number, y: number): HomeRoom | undefined =>
  plan.rooms.find((room) => isIn(room.box, x, y));

/** Whether a line runs from left to right, not from back to front. */
export const isLevel = ([, b, , d]: Line): boolean => b === d;

/** Where a line starts and ends along the way it runs, the smaller number first. */
export const spanOf = (line: Line): [start: number, end: number] => {
  const [a, b, c, d] = line;
  return isLevel(line) ? [Math.min(a, c), Math.max(a, c)] : [Math.min(b, d), Math.max(b, d)];
};

/** The smallest box around the home with its walls. */
export function homeBounds(plan: HomePlanShape): Box {
  const boxes = plan.rooms.map((room) => room.box);
  return [
    Math.min(...boxes.map((box) => box[0])) - WALL,
    Math.min(...boxes.map((box) => box[1])) - WALL,
    Math.max(...boxes.map((box) => box[2])) + WALL,
    Math.max(...boxes.map((box) => box[3])) + WALL,
  ];
}

/** The part of a plan that is seen from above: its middle and its size, with the space around it. */
export interface SeenPart {
  /** The middle of the part, from left to right. */
  x: number;
  /** The middle of the part, from back to front. */
  y: number;
  /** How wide the part is, in units. */
  width: number;
  /** How deep the part is, in units. */
  height: number;
}

/** Which part of the plan is seen from above, the whole home or one room. */
export function homeView(plan: HomePlanShape, room?: string | null): SeenPart {
  const one = room == null ? undefined : plan.rooms.find((candidate) => candidate.id === room);
  const box = one?.box ?? homeBounds(plan);
  const around = one ? AROUND_ROOM : AROUND;
  const [x, y] = middleOf(box);
  return { x, y, width: box[2] - box[0] + around, height: box[3] - box[1] + around };
}

/**
 * On which side of a place on a wall nothing of the home is. `-1`: outside is above or left. `1`: below or right. `0`: rooms on both
 * sides.
 */
export function outsideOf(plan: HomePlanShape, x: number, y: number, isFlat: boolean): -1 | 0 | 1 {
  const off = WALL + 2;
  const before = roomAt(plan, isFlat ? x : x - off, isFlat ? y - off : y);
  const after = roomAt(plan, isFlat ? x : x + off, isFlat ? y + off : y);
  if (!before === !after) return 0;
  return before ? 1 : -1;
}

/** The room a window, a blind or a door belongs to: the one inside of it. */
export function roomOf(plan: HomePlanShape, line: Line): HomeRoom | undefined {
  const [x, y] = middleOf(line);
  const off = WALL + 2;
  if (isLevel(line)) return roomAt(plan, x, y + off) ?? roomAt(plan, x, y - off);
  return roomAt(plan, x + off, y) ?? roomAt(plan, x - off, y);
}
