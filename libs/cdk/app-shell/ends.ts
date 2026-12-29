import { endsIn, partOf, partSelector, rowOf, wordsIn } from "./parts.ts";
import { share, zoomOf } from "./places.ts";

/** Share of the way of the menu at which something at the end of a row begins to show, behind a name of usual length. */
const FROM = 0.7;

/** How something at the end of a row goes along with the edge of the menu. */
export interface EndWay {
  /** Pixels it can go until it stands at the name before it. There it waits, the name does not move. */
  room: number;
  /** Share of the way of the menu at which it begins to show: until then the edge would lie over it. */
  from: number;
}

/** The way of something that stands still, or has no name before it. */
export const FREE: EndWay = { room: Infinity, from: FROM };

/** Pixels around something at the end of a row while the menu is open. */
interface EndRoom {
  /** From it to the letters of the name before it. */
  toName: number;
  /** From it to the edge of the menu on its other side. */
  toEdge: number;
}

/** Knows how close the names stand to what is at the end of their rows. */
export interface EndWays {
  /** Measures every row. The menu has to be open in the layout, with nothing on its way. */
  measure: () => void;
  /** Tells how an end goes if the edge of the menu goes so many pixels. */
  wayOf: (end: HTMLElement, travel: number) => EndWay;
}

/** Tells how clear something at the end of a row is. It is clear only once it stands at its place. */
export const endAt = (words: number, from = FROM): number => share((words - from) / (1 - from));

/** Tells how many pixels lie between the letters of a name and what stands beside it, on either side. */
function gapBetween(name: HTMLElement, beside: DOMRect): number {
  const letters = name.ownerDocument.createRange();
  letters.selectNodeContents(name);
  const text = letters.getBoundingClientRect();
  const box = name.getBoundingClientRect();
  // A box may be wider than its letters, and letters that do not fit reach beyond their box.
  const left = Math.max(text.left, box.left);
  const right = Math.min(text.right, box.right);
  return Math.max(beside.left - right, left - beside.right, 0);
}

/** Finds the row that an end belongs to: it stands in the row itself, or beside it in the same item. */
const rowAround = (end: HTMLElement): Element | null =>
  end.closest(partSelector("row")) ?? rowOf(end.closest(partSelector("item")));

/** Gives all ends of one row the room of the first of them: they go as one, or the next would come over it. */
function shareRooms(rooms: Map<HTMLElement, EndRoom>): void {
  const nearest = new Map<Element | null, number>();
  for (const [end, { toName }] of rooms) {
    const row = rowAround(end);
    nearest.set(row, Math.min(nearest.get(row) ?? Infinity, toName));
  }
  for (const [end, room] of rooms) room.toName = nearest.get(rowAround(end))!;
}

/** Lets what stands at the end of a row stop at the name before it, and be gone before the edge comes over it. */
export function createEndWays(root: HTMLElement): EndWays {
  /** What was measured last, for every end. */
  let rooms = new Map<HTMLElement, EndRoom>();

  /** Measures the room of one end. */
  function roomOf(end: HTMLElement, menu: DOMRect, zoom: number): EndRoom {
    const box = end.getBoundingClientRect();
    const row = rowAround(end);
    const toName = Math.min(...(row ? wordsIn(row) : []).map((name) => gapBetween(name, box))) / zoom;
    const toEdge = Math.min(menu.right - box.right, box.left - menu.left) / zoom;
    return { toName, toEdge: Math.max(0, toEdge) };
  }

  return {
    /** Forgets what was measured before, rows may have come and gone. */
    measure() {
      const menu = partOf(root, "menu")?.getBoundingClientRect();
      if (!menu) return;
      const zoom = zoomOf(root);
      rooms = new Map(endsIn(root).map((end) => [end, roomOf(end, menu, zoom)]));
      shareRooms(rooms);
    },
    /** Counts back from the place where it stands at the end of the way. */
    wayOf(end, travel) {
      const room = rooms.get(end);
      if (!room || travel <= 0) return FREE;
      return { room: room.toName, from: Math.max(FROM, 1 - (room.toName + room.toEdge) / travel) };
    },
  };
}
