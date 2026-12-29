import { clamp } from "../../gestures/index.tsx";
import { mixRgb } from "../../light-tone/index.tsx";
import { css, times } from "../colors.ts";
import type { Paint } from "../colors.ts";
import { stairPart, wallParts } from "../floors.ts";
import type { WallParts } from "../floors.ts";
import { OUTER } from "../painter/camera.ts";
import type { HomePainter } from "../painter/types.ts";
import { WALL } from "../plan.ts";
import type { HomePlanShape, HomeStairs } from "../plan.ts";

const known = new WeakMap<HomePlanShape, WallParts>();

/** The walls of a plan in parts. The same objects for the same plan, because every picture asks for them. */
function wallsOf(plan: HomePlanShape): WallParts {
  let walls = known.get(plan);
  if (!walls) known.set(plan, (walls = wallParts(plan)));
  return walls;
}

/** Draws the ceiling of a floor that lies under another one, with the tops of its walls. */
export function drawLid(painter: HomePainter, plan: HomePlanShape, paint: Paint, share: number): void {
  if (share < 0.004) return;
  const { outer, inner } = wallsOf(plan);
  painter.onFloor((pen) => {
    pen.globalAlpha = share;
    pen.fillStyle = css(paint.cap);
    fillRooms(pen, plan, WALL);
    pen.fillStyle = css(mixRgb(paint.floor, paint.side, 0.45));
    fillRooms(pen, plan, -WALL);
    for (const [a, b, c, d] of inner) {
      const [dx, dy] = b === d ? [1, 3] : [3, 1];
      pen.fillRect(a - dx, b - dy, c - a + 2 * dx, d - b + 2 * dy);
    }
    pen.strokeStyle = css(paint.cap);
    pen.lineWidth = 2 * WALL;
    pen.lineCap = "square";
    pen.beginPath();
    for (const [a, b, c, d] of outer) {
      pen.moveTo(a, b);
      pen.lineTo(c, d);
    }
    pen.stroke();
  }, OUTER);
}

/** Fills the ground of every room, larger or smaller by this much on each side. */
function fillRooms(pen: CanvasRenderingContext2D, plan: HomePlanShape, grow: number): void {
  for (const { box } of plan.rooms) {
    const [a, b, c, d] = box;
    pen.fillRect(a - grow, b - grow, c - a + 2 * grow, d - b + 2 * grow);
  }
}

/** Draws the hole that stairs from below come through, with their last steps. */
export function drawHole(painter: HomePainter, stairs: HomeStairs, paint: Paint, strength: number): void {
  painter.onFloor((pen) => {
    pen.globalAlpha = clamp(strength, 0.2, 1);
    const [a, b, c, d] = stairs.box;
    pen.fillStyle = css(times(paint.slab, paint.dark > 0.5 ? 0.8 : 0.72));
    pen.fillRect(a, b, c - a, d - b);
    pen.fillStyle = css(times(paint.body, 0.94));
    for (let step = 0; step < 5; step++) {
      const [p, q, r, s] = stairPart(stairs, 8 - step, 0.8);
      pen.globalAlpha *= 0.8;
      pen.fillRect(p, q, r - p, s - q);
    }
  });
}
