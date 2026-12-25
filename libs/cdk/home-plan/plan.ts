// A home as plain data, and what follows from it: which room a point is in, which walls are outside, where light gets to.
// Nothing here needs a browser: the server draws its first picture from the same numbers.
import { clamp } from "../gestures/utils.ts";

/** Units of your own, for example 1 = 3 cm. x grows to the right, y towards the viewer. */
export type Point = readonly [x: number, y: number];
export type Box = readonly [left: number, top: number, right: number, bottom: number];
/** Straight along x or y. */
export type Line = readonly [x0: number, y0: number, x1: number, y1: number];

export interface HomeRoom {
  id: string;
  name: string;
  /** To the middle of its walls. */
  box: Box;
  /** Where the name stands in the flat plan. By default in the corner. */
  labelAt?: Point;
}

export interface HomeLamp {
  id: string;
  name: string;
  at: Point;
  /** How far its light goes. */
  reach: number;
  /** How high it is. @default "ceiling" */
  kind?: "ceiling" | "pendant" | "floor" | "desk";
}

export interface HomeBlind {
  id: string;
  name: string;
  /** Parts of walls. One blind may hang in several windows. */
  windows: readonly Line[];
}

export interface HomeDoor {
  id: string;
  name: string;
  /** Lies on a wall. It turns around the first end and opens into the room. */
  line: Line;
}

export interface HomeFurniture {
  box: Box;
  /** From the floor to its top. */
  height: number;
  /** @default 4 */
  corner?: number;
  /** Lies on another piece: a cushion, the back of a sofa. The flat plan leaves it out. */
  isOnTop?: boolean;
  /** Lighter (above 1) or darker than the rest. @default 1 */
  shade?: number;
}

export interface HomePlanShape {
  rooms: readonly HomeRoom[];
  /** Middle lines of the walls. A gap is an open passage; doors and windows lie on a wall that goes on. */
  walls: readonly Line[];
  /** Windows without a blind. */
  windows?: readonly Line[];
  blinds?: readonly HomeBlind[];
  doors?: readonly HomeDoor[];
  lamps?: readonly HomeLamp[];
  furniture?: readonly HomeFurniture[];
  /** What is around the home. `HomePlan` leaves it out; `RoverMap` and `WateringZones` draw it. */
  garden?: GardenShape;
}

export interface GardenZone {
  id: string;
  name: string;
  box: Box;
  /** A lawn is sprayed; beds and trees are watered drop by drop. @default "lawn" */
  kind?: "lawn" | "bed" | "trees";
  /** Where water comes out and how far it goes. Worked out from the size of the zone when it is not given. */
  heads?: readonly GardenHead[];
}
export type GardenHead = readonly [x: number, y: number, reach: number];

/** A tree or a bush: the middle of its trunk and half the width of its crown. */
export interface GardenPlant {
  at: Point;
  size: number;
}

export interface GardenShape {
  /** The whole ground, with the home on it. */
  lot: Box;
  zones: readonly GardenZone[];
  trees?: readonly GardenPlant[];
  bushes?: readonly GardenPlant[];
  /** Where the pump takes its water. */
  well?: Point;
}

/** Half a wall. */
export const WALL = 2;
/** Free space around the whole home and around one room. */
const AROUND = 38;
const AROUND_ROOM = 26;

export const isIn = ([a, b, c, d]: Box, x: number, y: number, slack = 0): boolean => x >= a - slack && x <= c + slack && y >= b - slack && y <= d + slack;
export const middleOf = ([a, b, c, d]: Box | Line): Point => [(a + c) / 2, (b + d) / 2];
export const roomAt = (plan: HomePlanShape, x: number, y: number): HomeRoom | undefined => plan.rooms.find((room) => isIn(room.box, x, y));
export const isLevel = ([, b, , d]: Line): boolean => b === d;

/** The home with its walls. */
export function homeBounds(plan: HomePlanShape): Box {
  const boxes = plan.rooms.map((room) => room.box);
  return [
    Math.min(...boxes.map((box) => box[0])) - WALL,
    Math.min(...boxes.map((box) => box[1])) - WALL,
    Math.max(...boxes.map((box) => box[2])) + WALL,
    Math.max(...boxes.map((box) => box[3])) + WALL,
  ];
}

/** Which part of the plan is seen from above, the whole home or one room: middle and size, with the space around it. */
export function homeView(plan: HomePlanShape, room?: string | null): { x: number; y: number; width: number; height: number } {
  const one = room == null ? undefined : plan.rooms.find((candidate) => candidate.id === room);
  const box = one?.box ?? homeBounds(plan);
  const around = one ? AROUND_ROOM : AROUND;
  const [x, y] = middleOf(box);
  return { x, y, width: box[2] - box[0] + around, height: box[3] - box[1] + around };
}

/** `-1`: outside is above or left of this place on a wall. `1`: below or right. `0`: rooms on both sides. */
export function outsideOf(plan: HomePlanShape, x: number, y: number, isFlat: boolean): -1 | 0 | 1 {
  const off = WALL + 2;
  const before = roomAt(plan, isFlat ? x : x - off, isFlat ? y - off : y);
  const after = roomAt(plan, isFlat ? x : x + off, isFlat ? y + off : y);
  return !before && after ? -1 : before && !after ? 1 : 0;
}

/** The room a window, a blind or a door belongs to: the one inside of it. */
export function roomOf(plan: HomePlanShape, line: Line): HomeRoom | undefined {
  const [x, y] = middleOf(line);
  const off = WALL + 2;
  return isLevel(line) ? (roomAt(plan, x, y + off) ?? roomAt(plan, x, y - off)) : (roomAt(plan, x + off, y) ?? roomAt(plan, x - off, y));
}

/** Corners of the shape that light from a point fills: rays to every end of a wall, each as far as the nearest wall. */
export function lightShape(walls: readonly Line[], x: number, y: number): Point[] {
  const angles: number[] = [];
  for (const [a, b, c, d] of walls) {
    for (const angle of [Math.atan2(b - y, a - x), Math.atan2(d - y, c - x)]) angles.push(angle - 1e-4, angle, angle + 1e-4);
  }
  angles.sort((a, b) => a - b);
  return angles.map((angle) => {
    const dx = Math.cos(angle);
    const dy = Math.sin(angle);
    let way = 1e4;
    for (const [a, b, c, d] of walls) {
      const ex = c - a;
      const ey = d - b;
      const cross = dx * ey - dy * ex;
      if (Math.abs(cross) < 1e-9) continue;
      const along = ((a - x) * ey - (b - y) * ex) / cross;
      const share = ((a - x) * dy - (b - y) * dx) / cross;
      if (along > 0 && along < way && share >= -1e-6 && share <= 1 + 1e-6) way = along;
    }
    return [x + dx * way, y + dy * way] as const;
  });
}

/** How far the sun reaches into a room through an open window. */
const SUN = 92;

/** Sunlight on the floor. The sun stands top left; the lower the blind hangs, the shorter the light. */
export function sunShape(plan: HomePlanShape, window: Line, open: number): { room: HomeRoom; points: readonly Point[]; from: Point; to: Point } | undefined {
  const isFlat = isLevel(window);
  const [x, y] = middleOf(window);
  const room = roomOf(plan, window);
  if (open <= 0.01 || !room || outsideOf(plan, x, y, isFlat) !== -1) return undefined;
  const side = 0.55 * SUN * open;
  const deep = 0.84 * SUN * open;
  if (isFlat) {
    const [p, q] = [Math.min(window[0], window[2]), Math.max(window[0], window[2])];
    const points: Point[] = [
      [p, y],
      [q, y],
      [q + side, y + deep],
      [p + side, y + deep],
    ];
    return { room, points, from: [0, y], to: [0, y + deep] };
  }
  const [p, q] = [Math.min(window[1], window[3]), Math.max(window[1], window[3])];
  const points: Point[] = [
    [x, p],
    [x, q],
    [x + deep, q + side],
    [x + deep, p + side],
  ];
  return { room, points, from: [x, 0], to: [x + deep, 0] };
}

/** The part of a window that is open: a blind closes it from its first end. */
export const openPart = ([a, b, c, d]: Line, open: number): Line => [c + (a - c) * open, d + (b - d) * open, c, d];

export type HomeDeviceKind = "lamp" | "blind" | "door";
export interface HomeDevice {
  id: string;
  name: string;
  kind: HomeDeviceKind;
  /** Id of its room. */
  room: string | undefined;
  /** Where it is, and how high in 3D. */
  at: Point;
  height: number;
}

const LAMP_HEIGHT = { ceiling: 36, pendant: 30, floor: 27, desk: 16 };
export const lampHeight = (lamp: HomeLamp): number => LAMP_HEIGHT[lamp.kind ?? "ceiling"];

/** Everything in the home that can be asked for something. */
export function homeDevices(plan: HomePlanShape): HomeDevice[] {
  return [
    ...(plan.lamps ?? []).map((lamp): HomeDevice => ({
      id: lamp.id,
      name: lamp.name,
      kind: "lamp",
      room: roomAt(plan, ...lamp.at)?.id,
      at: lamp.at,
      height: lampHeight(lamp),
    })),
    ...(plan.blinds ?? []).map(({ id, name, windows }): HomeDevice => {
      const line = windows[0]!;
      return { id, name, kind: "blind", room: roomOf(plan, line)?.id, at: middleOf(line), height: 26 };
    }),
    ...(plan.doors ?? []).map(({ id, name, line }): HomeDevice => ({ id, name, kind: "door", room: roomOf(plan, line)?.id, at: middleOf(line), height: 20 })),
  ];
}

/** Points inside a lamp, side by side: together they stand for one lamp with a size, which makes soft edges. */
export function lampPoints(plan: HomePlanShape, lamp: HomeLamp, count: number): Point[] {
  const box = roomAt(plan, ...lamp.at)?.box ?? homeBounds(plan);
  return Array.from({ length: count }, (_, n) => {
    const turn = n * 2.4;
    const away = count > 1 ? 6 * Math.sqrt(n / (count - 1)) : 0;
    return [
      clamp(lamp.at[0] + Math.cos(turn) * away, box[0] + WALL, box[2] - WALL),
      clamp(lamp.at[1] + Math.sin(turn) * away, box[1] + WALL, box[3] - WALL),
    ] as const;
  });
}

/** How light gets weaker on its way: place from 0 to 1, strength. */
export const LIGHT_FALL: readonly (readonly [number, number])[] = [
  [0, 1],
  [0.25, 0.86],
  [0.5, 0.55],
  [0.75, 0.22],
  [1, 0],
];
