import type { Box, Point } from "../home-plan/plan.ts";

/** How a room or a lawn is done in lanes, in units of the plan. */
interface LaneOptions {
  /** Between two lanes. The last one may be a little nearer. */
  lane: number;
  /** Between the lanes and the edge of the box. */
  inset: number;
}

/** Up and down in a box, from the corner that is nearest to a point. */
export function lanesIn([a, b, c, d]: Box, [x, y]: Point, { lane, inset }: LaneOptions): Point[] {
  const left = Math.min(a + inset, (a + c) / 2);
  const top = Math.min(b + inset, (b + d) / 2);
  const right = Math.max(c - inset, (a + c) / 2);
  const bottom = Math.max(d - inset, (b + d) / 2);
  const count = Math.max(1, Math.round((bottom - top) / lane));
  const isUp = Math.abs(y - bottom) < Math.abs(y - top);
  const [start, end] = isUp ? [bottom, top] : [top, bottom];
  let isLeft = Math.abs(x - left) < Math.abs(x - right);
  const points: Point[] = [];
  for (let i = 0; i <= count; i++) {
    const at = start + ((end - start) * i) / count;
    points.push([isLeft ? left : right, at], [isLeft ? right : left, at]);
    isLeft = !isLeft;
  }
  return points;
}
