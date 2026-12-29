import { mixRgb } from "../../light-tone/tone.ts";
import { css } from "../colors.ts";
import { isLevel, middleOf, outsideOf, roomOf } from "../plan.ts";
import type { HomeDoor, HomePlanShape, Point } from "../plan.ts";
import type { PaintTools } from "./painter.ts";
import { fillQuad, strokeLine } from "./shapes.ts";
import type { Thing, WallSide } from "./things.ts";
import { heightOf } from "./wall-height.ts";

/** How far a door that is fully open has turned, in radians for each unit of its value. */
const SWING = 0.5;

/** The leaf of a door. It turns around the first end of its line and opens into its room. */
interface Leaf extends WallSide {
  /** The door as the plan has it. */
  readonly door: HomeDoor;
  /** Ids of the rooms it belongs to: the one it opens into. */
  readonly rooms: readonly string[];
  /** The middle of the closed door. */
  readonly middle: Point;
  /** One unit along the wall, from the first end of the door to the second. */
  readonly along: Point;
  /** One unit from the wall into the room. */
  readonly inward: Point;
  /** How wide the door is. */
  readonly width: number;
}

/** Works out where a door hangs and which way it opens. */
function hangDoor(plan: HomePlanShape, door: HomeDoor): Leaf {
  const [a, b, c, d] = door.line;
  const isFlat = isLevel(door.line);
  const width = Math.hypot(c - a, d - b);
  const middle = middleOf(door.line);
  const room = roomOf(plan, door.line);
  const isRoomBefore = room && middleOf(room.box)[isFlat ? 1 : 0] < middle[isFlat ? 1 : 0];
  const side = isRoomBefore ? -1 : 1;
  return {
    door,
    isFlat,
    middle,
    width,
    edge: outsideOf(plan, ...middle, isFlat),
    along: [(c - a) / width, (d - b) / width],
    inward: isFlat ? [0, side] : [side, 0],
    rooms: room ? [room.id] : [],
  };
}

/** The ground a door needs when it is half open, to find out who hides whom. */
function groundOf({ door, along, inward, width }: Leaf): Thing["ground"] {
  const [a, b, c, d] = door.line;
  const x = a + (along[0] + inward[0]) * width * 0.5;
  const y = b + (along[1] + inward[1]) * width * 0.5;
  return [Math.min(a, c, x), Math.min(b, d, y), Math.max(a, c, x), Math.max(b, d, y)];
}

/** Turns the doors of a plan into things that draw themselves. */
export function createDoors(plan: HomePlanShape, { camera, frame }: PaintTools): Thing[] {
  /** Draws the leaf as open as it is now, as high as the wall it hangs in. */
  const drawLeaf = (leaf: Leaf): void => {
    const { door, along, inward, width } = leaf;
    const { now, paint, pen } = frame;
    const { at } = camera;
    const [x, y] = door.line;
    const top = heightOf(leaf, camera, now);
    const angle = (now.doors[door.id] ?? 0) * SWING;
    const [far, out] = [Math.cos(angle) * width, Math.sin(angle) * width];
    const endX = x + along[0] * far + inward[0] * out;
    const endY = y + along[1] * far + inward[1] * out;
    if (camera.up > 0.01) {
      const color = css(mixRgb(paint.side, paint.cap, 0.55));
      fillQuad(pen, color, [at(x, y), at(endX, endY), at(endX, endY, top), at(x, y, top)]);
    }
    pen.strokeStyle = css(paint.cap);
    pen.lineWidth = 2.4 * camera.scale;
    strokeLine(pen, at(x, y, top), at(endX, endY, top));
  };

  return (plan.doors ?? []).map((door): Thing => {
    const leaf = hangDoor(plan, door);
    return {
      rooms: leaf.rooms,
      ground: groundOf(leaf),
      /** Draws the door as open as it is now. */
      draw: () => drawLeaf(leaf),
    };
  });
}
