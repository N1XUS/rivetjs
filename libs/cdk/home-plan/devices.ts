import { middleOf, roomAt, roomOf } from "./plan.ts";
import type { HomeBlind, HomeDoor, HomeLamp, HomePlanShape, Line, Point } from "./plan.ts";

/** What a device is, which decides how its state is drawn. */
export type HomeDeviceKind = "lamp" | "blind" | "door";

/** Something in the home that can be asked for something: a lamp, a blind or a door. */
export interface HomeDevice {
  /** Names the device in `states`, as in the plan. */
  id: string;
  /** The name a screen reader says. */
  name: string;
  /** What the device is, a lamp, a blind or a door. */
  kind: HomeDeviceKind;
  /** Id of its room, nothing for one outside of all rooms. */
  room: string | undefined;
  /** Where the device is, seen from above. */
  at: Point;
  /** How high the device is when the home stands. */
  height: number;
}

const LAMP_HEIGHT = { ceiling: 36, pendant: 30, floor: 27, desk: 16 };
const BLIND_HEIGHT = 26;
const DOOR_HEIGHT = 20;

/** How high a lamp hangs or stands. */
export const lampHeight = (lamp: HomeLamp): number => LAMP_HEIGHT[lamp.kind ?? "ceiling"];

/** Everything in the home that can be asked for something: lamps first, then blinds, then doors. */
export function homeDevices(plan: HomePlanShape): HomeDevice[] {
  /** Describes a device in a wall by the middle of its line. */
  const inWall = (
    { id, name }: HomeBlind | HomeDoor,
    kind: HomeDeviceKind,
    line: Line,
    height: number,
  ): HomeDevice => ({
    id,
    name,
    kind,
    room: roomOf(plan, line)?.id,
    at: middleOf(line),
    height,
  });
  return [
    ...(plan.lamps ?? []).map((lamp): HomeDevice => ({
      id: lamp.id,
      name: lamp.name,
      kind: "lamp",
      room: roomAt(plan, ...lamp.at)?.id,
      at: lamp.at,
      height: lampHeight(lamp),
    })),
    ...(plan.blinds ?? []).map((blind) => inWall(blind, "blind", blind.windows[0]!, BLIND_HEIGHT)),
    ...(plan.doors ?? []).map((door) => inWall(door, "door", door.line, DOOR_HEIGHT)),
  ];
}
