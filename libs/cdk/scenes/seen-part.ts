import type { Shape } from "./measure.ts";
import { lookAt, seenCopies } from "./seen-items.ts";
import { plus, still } from "./tracks.ts";
import type { Num, Track } from "./tracks.ts";
import type { MovingPart, SeenPart } from "./types.ts";

/** Every shape that is on screen, by its part. */
export type SeenParts = Map<HTMLElement, SeenPart>;

/** A scene at rest, as something the next change can start from. */
export const seenShape = (shape: Shape): SeenPart => ({
  x: still(shape.x),
  y: still(shape.y),
  w: still(shape.w),
  h: still(shape.h),
  r: still(shape.r),
  color: shape.color,
  items: seenCopies(shape.items),
  shapes: [shape],
  shadows: shape.shadow === "none" ? [] : [{ shape, opacity: still(1) }],
});

/** What shows at rest. `last` is what was measured before, for scenes the app took away since. */
export function lookAtRest(now: Shape[], last: Shape[]): SeenParts {
  const seen: SeenParts = new Map(now.map((shape) => [shape.part, seenShape(shape)]));
  for (const shape of last) {
    const isTakenAway = !shape.scene.isConnected && shape.part.isConnected && !seen.has(shape.part);
    // Its shape is still where the next one starts, what was in it is gone.
    if (isTakenAway) seen.set(shape.part, { ...seenShape(shape), items: new Map(), shapes: [], shadows: [] });
  }
  return seen;
}

/** A shape in the middle of a change. `num` reads a track with its speed. */
function seenMoving(each: MovingPart, num: (track: Track) => Num): SeenPart {
  const { anchor, box, group, color } = each;
  const w = num(box.w);
  const h = num(box.h);
  return {
    x: plus(num(each.x), w, -anchor[0]),
    y: plus(num(each.y), h, -anchor[1]),
    w,
    h,
    r: num(box.r),
    color: group ? getComputedStyle(group).backgroundColor : color[1],
    items: lookAt(each.items, box, num),
    shapes: each.shapes,
    shadows: each.shadows.map(({ shape, opacity }) => ({ shape, opacity: num(opacity) })),
  };
}

/** What shows in the middle of a change, with the speed everything has. */
export const lookAtMoving = (moving: MovingPart[], num: (track: Track) => Num): SeenParts =>
  new Map(moving.map((each) => [each.part, seenMoving(each, num)]));
