import { clamp } from "../gestures/index.tsx";
import type { Shape } from "./measure.ts";
import { boxTracks, planItems, steadiest } from "./plan.ts";
import type { SeenParts } from "./seen-part.ts";
import { plus, still, track } from "./tracks.ts";
import type { Num, Read } from "./tracks.ts";
import type { MovingPart, MovingShadow, Rect, SeenPart } from "./types.ts";

/** Direction of a value: across or down. */
type Axis = "x" | "y";

/** The box of a shape without its speed. */
const flat = ({ x, y, w, h, r }: SeenPart): Rect => ({ x: x[0], y: y[0], w: w[0], h: h[0], r: r[0] });

/** A place relative to the root. */
interface Point {
  /** From the left edge of the root. */
  x: number;
  /** From the top edge of the root. */
  y: number;
}

/** Point in the middle of a box. */
const middle = ({ x, y, w, h }: Rect): Point => ({ x: x + w / 2, y: y + h / 2 });

/** A drop inside the nearest other shape: where a part comes from, and where it goes. */
function dropAt(center: Point, size: number, others: Rect[]): Rect {
  /** How far the middle of a shape is from the part. */
  const distance = (o: Rect): number => Math.hypot(o.x + o.w / 2 - center.x, o.y + o.h / 2 - center.y);
  const near = others.reduce<Rect | undefined>(
    (best, each) => (!best || distance(each) < distance(best) ? each : best),
    undefined,
  );
  if (!near) return { x: center.x, y: center.y, w: 0, h: 0, r: 0 };
  const d = Math.min(near.h, near.w, size) * 0.9;
  const left = near.x + near.h / 2;
  const top = near.y + d / 2 + 1;
  const x = clamp(center.x, left, Math.max(left, near.x + near.w - near.h / 2));
  const y = clamp(center.y, top, Math.max(top, near.y + near.h - d / 2 - 1));
  return { x: x - d / 2, y: y - d / 2, w: d, h: d, r: d / 2 };
}

/** Where a part that is not on screen yet comes out: a drop in the shape next to it. */
function comingOut(part: HTMLElement, target: Shape, before: SeenParts): SeenPart {
  const others = [...before].filter(([other]) => other !== part).map(([, each]) => flat(each));
  const from = dropAt(middle(target), target.h, others);
  return {
    x: still(from.x),
    y: still(from.y),
    w: still(from.w),
    h: still(from.h),
    r: still(from.r),
    color: target.color,
    items: new Map(),
    shapes: [],
    shadows: [],
  };
}

/** Where a part without a next scene goes: a drop in the shape next to it. */
function goingIn(part: HTMLElement, seen: SeenPart, targets: Map<HTMLElement, Shape>): Rect {
  const others = [...targets].filter(([other]) => other !== part).map(([, each]) => each);
  return dropAt(middle(flat(seen)), seen.h[0], others);
}

/** Shadows of other scenes fade out, that of the next one fades in. */
function planShadows(seen: SeenPart, target: Shape | undefined): MovingShadow[] {
  const shadows = seen.shadows
    .filter(({ shape }) => shape.scene !== target?.scene)
    .map(({ shape, opacity }) => ({ shape, opacity: track("opacity", opacity, 0) }));
  if (target && target.shadow !== "none") {
    const same = seen.shadows.find(({ shape }) => shape.scene === target.scene);
    shadows.push({ shape: target, opacity: track("opacity", same?.opacity ?? still(0), 1) });
  }
  return shadows;
}

/** Plans the way of one shape from what is on screen to its next scene. */
export function planPart(part: HTMLElement, before: SeenParts, targets: Map<HTMLElement, Shape>): MovingPart {
  const target = targets.get(part);
  const seen = before.get(part) ?? comingOut(part, target!, before);
  const goal: Rect = target ?? goingIn(part, seen, targets);
  const isSplit = !target || !before.has(part);

  /** Where a point of the shape is now. */
  const at = (axis: Axis, anchor: number): Num => plus(seen[axis], axis === "x" ? seen.w : seen.h, anchor);
  /** Where the same point ends. */
  const end = (axis: Axis, anchor: number): number => goal[axis] + anchor * (axis === "x" ? goal.w : goal.h);
  /** The point that moves least, or the middle of a drop. */
  const pick = (axis: Axis): number =>
    isSplit ? 0.5 : steadiest((anchor) => at(axis, anchor)[0] - end(axis, anchor));

  const anchor: [number, number] = [pick("x"), pick("y")];
  const box = boxTracks(seen.w, seen.h, seen.r, goal);
  const leaving = seen.shapes.filter((shape) => shape.scene !== target?.scene && shape.scene.isConnected);
  return {
    part,
    anchor,
    x: track("shape", at("x", anchor[0]), end("x", anchor[0])),
    y: track("shape", at("y", anchor[1]), end("y", anchor[1])),
    box,
    color: [seen.color, target?.color ?? seen.color],
    items: planItems(seen.items, target?.items ?? [], seen, box),
    shapes: target ? [...leaving, target] : leaving,
    target,
    isSplit,
    shadows: planShadows(seen, target),
  };
}

/** The box of a moving shape at one moment. */
export const rectAt = ({ x, y, anchor, box }: MovingPart, value: Read): Rect => {
  const w = Math.max(0, value(box.w));
  const h = Math.max(0, value(box.h));
  return {
    x: value(x) - anchor[0] * w,
    y: value(y) - anchor[1] * h,
    w,
    h,
    r: clamp(value(box.r), 0, Math.min(w, h) / 2),
  };
};
