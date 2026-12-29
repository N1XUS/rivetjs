import { reshaper, type Reshaper } from "../gestures/index.tsx";

/** How a tile comes forward for its alarm. */
const FORWARD = { stiffness: 210, damping: 28 };
/** How it goes back once the alarm is over. */
const BACK = { stiffness: 240, damping: 31 };

const rooms = new WeakMap<HTMLElement, Reshaper>();
/** Tiles that come forward or go back right now. */
const front = new WeakSet<Element>();

/** All parts of a group with one of these names, of every tile. */
const partsOf = (group: ParentNode, ...names: string[]): HTMLElement[] =>
  names.flatMap((name) => [...group.querySelectorAll<HTMLElement>(`[data-sensor-${name}]`)]);

/** Whether a tile of the group has an alarm: the others are rows then. */
export const hasAlarm = (group: HTMLElement | null): boolean => !!group?.querySelector("[data-raised]");

/** What moves when the tiles of a group change places. */
const createRoom = (group: HTMLElement): Reshaper =>
  reshaper(group, () => {
    const drawings = partsOf(group, "plot", "hours");
    const words = partsOf(group, "name", "note", "extra");
    // For an alarm the drawings fade where they are, they are not stretched.
    const isRow = hasAlarm(group);
    return {
      surfaces: partsOf(group, "tile"),
      slides: isRow ? words : [...words, ...drawings],
      scales: partsOf(group, "value"),
      // The others have no water.
      feet: partsOf(group, "pool").filter((pool) => front.has(pool.closest("[data-sensor-tile]")!)),
      stays: isRow ? drawings : [],
    };
  });

/** Gives the room of a group, one for all its tiles. */
const roomOf = (group: HTMLElement): Reshaper => {
  const room = rooms.get(group) ?? createRoom(group);
  rooms.set(group, room);
  return room;
};

/** Cleans up after the tiles have come to rest. */
const settle = (group: HTMLElement): void => {
  for (const tile of partsOf(group, "tile")) {
    tile.removeAttribute("data-lowering");
    if (!tile.hasAttribute("data-raised")) front.delete(tile);
  }
  if (!hasAlarm(group)) group.style.minHeight = "";
};

/** Writes whether a tile has an alarm. One that goes back is marked too, until it has come to rest. */
const setRaised = (tile: HTMLElement, isRaised: boolean): void => {
  tile.toggleAttribute("data-raised", isRaised);
  tile.toggleAttribute("data-lowering", !isRaised);
};

/** Brings a tile before the others for its alarm. The page around the group stays where it is. */
export function bringForward(tile: HTMLElement, group: HTMLElement): void {
  const room = roomOf(group);
  if (!group.style.minHeight) group.style.minHeight = `${group.offsetHeight}px`;
  front.add(tile);
  room.run(() => setRaised(tile, true), { ...FORWARD, onRest: () => settle(group) });
}

/** Sends a tile back between the others. It stays in front of them on the way. */
export function sendBack(tile: HTMLElement, group: HTMLElement): void {
  front.add(tile);
  roomOf(group).run(() => setRaised(tile, false), { ...BACK, onRest: () => settle(group) });
}
