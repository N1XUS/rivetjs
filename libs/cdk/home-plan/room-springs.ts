import { springValue } from "../gestures/index.tsx";
import type { SpringValue } from "../gestures/index.tsx";
import { keepOnly } from "./keep-by-id.ts";

const OPEN = { stiffness: 210, damping: 27 };

/**
 * One spring per room says how open it is. They are alike, so from one room to the next the two always add up to one and the camera goes
 * straight across.
 */
export interface RoomSprings {
  /** The room everything was told to open the last time. */
  readonly opened: string | undefined;
  /** Takes the ids of all rooms. A room that is gone is left. */
  take(ids: readonly string[]): void;
  /** Opens one room and closes the others. Without a room all are closed. */
  goTo(room: string | undefined): void;
  /** How open every room is now, by id: the same object every time. */
  read(): Readonly<Record<string, number>>;
  /** All springs, to see whether one of them still moves. */
  all(): SpringValue[];
}

/** Creates the springs of the rooms. The first room is open from the beginning. */
export function createRoomSprings(first: string | null | undefined): RoomSprings {
  const springs: Record<string, SpringValue> = {};
  const open: Record<string, number> = {};
  let opened = first ?? undefined;
  const rooms: RoomSprings = {
    get opened() {
      return opened;
    },
    take(ids) {
      if (opened !== undefined && !ids.includes(opened)) opened = undefined;
      /** Creates the spring of a room, which stands as the room does. */
      const create = (id: string): SpringValue => springValue(id === opened ? 1 : 0, { precision: 0.01 });
      keepOnly(springs, ids, create, (spring) => spring.stop());
      keepOnly(open, ids, () => 0);
    },
    goTo(room) {
      if (room === opened) return;
      for (const [id, spring] of Object.entries(springs)) {
        const isConcerned = id === room || id === opened || spring.get() !== 0 || spring.isMoving;
        if (isConcerned) spring.to(id === room ? 1 : 0, OPEN);
      }
      opened = room;
    },
    read() {
      for (const id in springs) open[id] = springs[id]!.get();
      return open;
    },
    all: () => Object.values(springs),
  };
  return rooms;
}
