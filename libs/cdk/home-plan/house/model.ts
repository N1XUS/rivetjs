import { homeDevices } from "../devices.ts";
import type { HomeDevice } from "../devices.ts";
import { builtFloors, houseBounds, isHouse } from "../floors.ts";
import type { HomeLevel } from "../layer/types.ts";
import { createHomePainter } from "../painter/painter.ts";
import type { HomePainter } from "../painter/types.ts";
import { homeBounds } from "../plan.ts";
import type { Box, HomeHouse, HomePlanShape, HomeStairs } from "../plan.ts";

/** A device and the floor it is on. */
interface PlacedDevice extends HomeDevice {
  /** The number of its floor, 0 for the lowest one. */
  readonly level: number;
}

/** A house taken apart, with a painter for every floor. Another plan is another model. */
export interface HouseModel {
  /** The plan as the app gave it, to notice another one. */
  readonly plan: HomePlanShape | HomeHouse;
  /** Whether there are floors. A single plan keeps the camera of its painter. */
  readonly isHouse: boolean;
  /** The floors with their stairs, the lowest one first. */
  readonly floors: readonly HomeLevel[];
  /** The stairs between the floors. */
  readonly stairs: readonly HomeStairs[];
  /** Draws each floor, in the order of `floors`. */
  readonly painters: readonly HomePainter[];
  /** The smallest box around all floors. */
  readonly bounds: Box;
  /** The devices of all floors. */
  readonly devices: readonly PlacedDevice[];
  /** The number of the floor of every room, by id. */
  readonly levelOfRoom: Readonly<Record<string, number>>;
}

/** Takes a house apart, and a single plan as a house with one floor. */
export function readHouse(plan: HomePlanShape | HomeHouse, page: Document): HouseModel {
  const hasFloors = isHouse(plan);
  const floors: readonly HomeLevel[] = hasFloors ? builtFloors(plan) : [plan];
  const levels = floors.flatMap(({ rooms }, level) => rooms.map(({ id }) => [id, level] as const));
  return {
    plan,
    isHouse: hasFloors,
    floors,
    stairs: hasFloors ? (plan.stairs ?? []) : [],
    painters: floors.map((floor) => createHomePainter(floor, page)),
    bounds: hasFloors ? houseBounds(plan) : homeBounds(plan),
    devices: floors.flatMap((floor, level) => homeDevices(floor).map((device) => ({ ...device, level }))),
    levelOfRoom: Object.fromEntries(levels),
  };
}

/** The number of the floor with this id, 0 for an id the house does not have. */
export const levelOfFloor = ({ floors }: HouseModel, id: string | null | undefined): number =>
  id == null
    ? 0
    : Math.max(
        0,
        floors.findIndex((floor) => floor.id === id),
      );
