import { springValue } from "../../gestures/index.tsx";
import type { SpringValue } from "../../gestures/index.tsx";
import { createRoomSprings } from "../room-springs.ts";
import type { RoomSprings } from "../room-springs.ts";
import { levelOfFloor } from "./model.ts";
import type { HouseModel } from "./model.ts";
import type { HomeHouseOptions } from "./types.ts";

const OPEN = { stiffness: 120, damping: 18 };
const CLOSE = { stiffness: 130, damping: 21 };
const ONE_FLOOR = { stiffness: 118, damping: 19.5 };
const MORE_FLOORS = { stiffness: 74, damping: 16 };

/**
 * Where the house is on its way to. The floor, how far the floors are apart and the open rooms are springs of their own, so any change can
 * start while another one is under way, and turn back from where it is.
 */
export interface HouseMotion {
  /** Which floor is looked at. Between two numbers it is on its way. */
  readonly floor: SpringValue;
  /** How far the floors are apart: 0 lie in each other, 1 is the whole house. */
  readonly apart: SpringValue;
  /** How open every room is. */
  readonly rooms: RoomSprings;
  /** The number of the floor that was asked for the last time. */
  level: number;
  /** Whether a finger pulls the house from floor to floor. Then nobody else may move it. */
  isPulled: boolean;
  /** Whether all floors are asked for at once. A single plan has no such view. */
  isWhole(): boolean;
  /** Takes another house. The floor that is looked at stays, whatever its number is now. */
  take(house: HouseModel): void;
  /** Whether the app asks for another room or another view than the last time. */
  hasOtherView(): boolean;
  /** Goes to the room, the view and the floor the app asks for. */
  follow(): void;
  /** Goes to a floor, by default with the speed it has. */
  goTo(level: number, velocity?: number): void;
}

/** Creates the motion of a house, which stands as the app asks for it. */
export function createHouseMotion(first: HouseModel, options: HomeHouseOptions): HouseMotion {
  const floor = springValue(0, { precision: 0.002 });
  const apart = springValue(0, { precision: 0.004 });
  const rooms = createRoomSprings(options.room);
  let house = first;

  /** The floor of the open room, else the one the app asks for. */
  const wantedLevel = (): number => {
    const { room } = options;
    return (room == null ? undefined : house.levelOfRoom[room]) ?? levelOfFloor(house, options.floor);
  };
  /** Whether all floors are asked for at once. */
  const isWhole = (): boolean => !!options.isWhole && house.floors.length > 1;

  let isApart = isWhole();
  const motion: HouseMotion = {
    floor,
    apart,
    rooms,
    level: wantedLevel(),
    isPulled: false,
    isWhole,
    take(next) {
      const now = levelOfFloor(next, house.floors[motion.level]?.id);
      house = next;
      if (now !== motion.level) floor.set((motion.level = now));
      rooms.take(Object.keys(next.levelOfRoom));
    },
    hasOtherView: () => (options.room ?? undefined) !== rooms.opened || isWhole() !== isApart,
    follow() {
      rooms.goTo(options.room ?? undefined);
      if (isWhole() !== isApart) {
        isApart = !isApart;
        apart.to(isApart ? 1 : 0, isApart ? OPEN : CLOSE);
      }
      const next = wantedLevel();
      if (!motion.isPulled && next !== motion.level) motion.goTo(next);
    },
    goTo(level, velocity) {
      motion.level = level;
      const isFar = Math.abs(level - floor.get()) > 1.2;
      const pace = isFar ? MORE_FLOORS : ONE_FLOOR;
      floor.to(level, velocity === undefined ? pace : { ...pace, velocity });
    },
  };
  apart.set(isApart ? 1 : 0);
  floor.set(motion.level);
  rooms.take(Object.keys(house.levelOfRoom));
  return motion;
}
