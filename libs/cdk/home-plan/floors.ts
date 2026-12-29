import { homeDevices } from "./devices.ts";
import type { HomeDevice } from "./devices.ts";
import { homeBounds, homeView, isLevel, middleOf, outsideOf, spanOf } from "./plan.ts";
import type {
  Box,
  HomeFloor,
  HomeFurniture,
  HomeHouse,
  HomePlanShape,
  HomeRoom,
  HomeStairs,
  Line,
  SeenPart,
} from "./plan.ts";

/** Pixels at the side of a house that belong to the button for its floors. */
export const HOUSE_SIDE = 60;
/** Pixels at the top of a flat house that belong to its name and the buttons. */
export const HOUSE_TOP = 64;
/** Free space around all floors, in units. */
export const HOUSE_AROUND = 34;
/** Free space around one room besides what a plan has, in units. */
export const HOUSE_ROOM = 6;
/** In the whole house a floor lies this much of its own depth behind the one below. */
export const HOUSE_GAP = 0.66;
/** Free space around the whole house with its floors apart, in units. */
export const HOUSE_WIDE = 26;
/** How many steps a staircase has. */
const STEPS = 9;

/* Which floors there are ------------------------------------------------------------------------- */

/** Whether something is a house with floors, not a single plan. */
export const isHouse = (plan: HomePlanShape | HomeHouse): plan is HomeHouse => "floors" in plan;

/** The floors of a house; a plan is its own only floor. */
export const floorsOf = (plan: HomePlanShape | HomeHouse): readonly HomePlanShape[] =>
  isHouse(plan) ? plan.floors : [plan];

/** The floor with this id, else the lowest one. */
export const floorOf = (house: HomeHouse, id: string | null | undefined): HomeFloor =>
  house.floors.find((floor) => floor.id === id) ?? house.floors[0]!;

/** The floor a room is on, nothing for a room the house does not have. */
export const floorOfRoom = (house: HomeHouse, room: string): HomeFloor | undefined =>
  house.floors.find(({ rooms }) => rooms.some(({ id }) => id === room));

/** The rooms of all floors, the lowest floor first. */
export const houseRooms = (plan: HomePlanShape | HomeHouse): readonly HomeRoom[] =>
  isHouse(plan) ? plan.floors.flatMap(({ rooms }) => rooms) : plan.rooms;

/** The devices of all floors, the lowest floor first. */
export const houseDevices = (plan: HomePlanShape | HomeHouse): readonly HomeDevice[] =>
  floorsOf(plan).flatMap(homeDevices);

/* How large the house is ------------------------------------------------------------------------- */

/** The smallest box around all floors with their walls, seen from above. */
export function houseBounds(house: HomeHouse): Box {
  const all = house.floors.map(homeBounds);
  return [
    Math.min(...all.map((box) => box[0])),
    Math.min(...all.map((box) => box[1])),
    Math.max(...all.map((box) => box[2])),
    Math.max(...all.map((box) => box[3])),
  ];
}

/** Which part is seen from above. The same for every floor, so nothing jumps between them. */
export function houseView(house: HomeHouse, room?: string | null): SeenPart {
  const floor = room == null ? undefined : floorOfRoom(house, room);
  if (floor) {
    const view = homeView(floor, room);
    return { ...view, width: view.width + HOUSE_ROOM, height: view.height + HOUSE_ROOM };
  }
  const bounds = houseBounds(house);
  const [a, b, c, d] = bounds;
  const [x, y] = middleOf(bounds);
  return { x, y, width: c - a + HOUSE_AROUND, height: d - b + HOUSE_AROUND };
}

/** All floors slid apart, seen from above. */
interface WholeHouse extends SeenPart {
  /** How far a floor lies behind the one below it, in units. */
  gap: number;
}

/** Which part is seen from above when all floors are slid apart. */
export function houseWhole(house: HomeHouse): WholeHouse {
  const [a, b, c, d] = houseBounds(house);
  const gap = (d - b) * HOUSE_GAP;
  const all = (house.floors.length - 1) * gap;
  return {
    x: (a + c) / 2,
    y: (b + d - all) / 2,
    width: c - a + HOUSE_WIDE,
    height: d - b + all + HOUSE_WIDE,
    gap,
  };
}

/* Stairs ----------------------------------------------------------------------------------------- */

/** One of the nine parts of a staircase, counted from its lower end. */
export function stairPart({ box: [a, b, c, d], to = "top" }: HomeStairs, i: number, gap = 0): Box {
  const isUp = to === "top" || to === "bottom";
  const long = (isUp ? d - b : c - a) / STEPS;
  const n = to === "top" || to === "left" ? STEPS - 1 - i : i;
  return isUp
    ? [a, b + n * long, c, b + (n + 1) * long - gap]
    : [a + n * long, b, a + (n + 1) * long - gap, d];
}

/** The steps on the lower floor, as furniture that gets higher from one to the next. */
export const stairSteps = (stairs: HomeStairs): HomeFurniture[] =>
  Array.from({ length: STEPS }, (_, i) => ({
    box: stairPart(stairs, i, 0.7),
    height: 4 + i * 4.3,
    corner: 0.4,
    shade: 1.1,
  }));

const built = new WeakMap<HomeHouse, readonly HomeFloor[]>();

/** The floors with the stairs that stand on them. The same objects for the same house. */
export function builtFloors(house: HomeHouse): readonly HomeFloor[] {
  const known = built.get(house);
  if (known) return known;
  const floors = house.floors.map((floor) => {
    const steps = (house.stairs ?? []).filter(({ from }) => from === floor.id).flatMap(stairSteps);
    return steps.length ? { ...floor, furniture: [...(floor.furniture ?? []), ...steps] } : floor;
  });
  built.set(house, floors);
  return floors;
}

/* Walls ------------------------------------------------------------------------------------------ */

/** The walls of a plan, cut where a room begins or ends. */
export interface WallParts {
  /** Walls with the outside on one side. */
  outer: Line[];
  /** Walls with a room on both sides. */
  inner: Line[];
}

/** Cuts the walls in parts and tells the outer ones from the others. */
export function wallParts(plan: HomePlanShape): WallParts {
  const parts: WallParts = { outer: [], inner: [] };
  for (const wall of plan.walls) {
    const isFlat = isLevel(wall);
    const [start, end] = spanOf(wall);
    const corners = plan.rooms.flatMap(({ box }) => (isFlat ? [box[0], box[2]] : [box[1], box[3]]));
    const cuts = [start, end, ...corners].filter((at) => at >= start && at <= end).sort((p, q) => p - q);
    for (let i = 1; i < cuts.length; i++) {
      const [p, q] = [cuts[i - 1]!, cuts[i]!];
      if (q <= p) continue;
      const part: Line = isFlat ? [p, wall[1], q, wall[1]] : [wall[0], p, wall[0], q];
      const isOuter = outsideOf(plan, ...middleOf(part), isFlat) !== 0;
      parts[isOuter ? "outer" : "inner"].push(part);
    }
  }
  return parts;
}
