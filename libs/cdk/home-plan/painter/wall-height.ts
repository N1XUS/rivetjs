import { mix, smooth } from "../numbers.ts";
import { middleOf } from "../plan.ts";
import type { Point } from "../plan.ts";
import type { Camera } from "./camera.ts";
import { OUTER } from "./camera.ts";
import type { PaintFrame } from "./frame.ts";
import type { WallSide } from "./things.ts";

/** How high a wall between two rooms is. */
const INNER = 29;
/** A wall that would hide the room steps down to this. */
const LOW = 6;

/** What decides how high a wall or a door is seen. */
interface Upright extends WallSide {
  /** The middle of it on the floor. */
  readonly middle: Point;
  /** Ids of the rooms it belongs to. */
  readonly rooms: readonly string[];
}

/** How far a wall has stepped down when it is this much between you and what is behind it. */
const stepDown = (towardsYou: number): number => smooth(towardsYou / 0.45);

/** How high a wall is drawn now. One between you and the room steps down, so it never hides what is behind it. */
export function heightOf(wall: Upright, { cos, sin, opened }: Camera, now: PaintFrame["now"]): number {
  const { edge, isFlat, middle, rooms } = wall;
  const way = isFlat ? cos : sin;
  const down = edge ? stepDown(edge * way) * (1 - (now.closed ?? 0)) : 0;
  const full = mix(edge ? OUTER : INNER, LOW, down) * (now.tallness ?? 1);
  let height = full;
  for (const { room, share } of opened) {
    if (!rooms.includes(room.id)) height -= full * share;
    else if (!edge) {
      const [x, y] = middleOf(room.box);
      const side = Math.sign(isFlat ? middle[1] - y : middle[0] - x);
      height -= (full - LOW) * stepDown(side * way) * share;
    }
  }
  return Math.max(0, height);
}
