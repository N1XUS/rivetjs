import { css } from "../colors.ts";
import { sunShape } from "../light-shape.ts";
import { homeBounds, WALL } from "../plan.ts";
import type { HomePlanShape, Line } from "../plan.ts";
import { SLAB } from "./camera.ts";
import type { OpenedRoom } from "./camera.ts";
import { CORNER } from "./furniture.ts";
import { VEIL } from "./marks.ts";
import type { PaintTools } from "./painter.ts";
import { fillBlock, fillQuad, tracePath } from "./shapes.ts";
import { isInFront } from "./things.ts";
import { windowsOf } from "./walls.ts";
import type { PlanWindow, Rim } from "./walls.ts";

/** Creates the drawing of everything that lies: the slab, the floors, light, sun and the plan of the furniture. */
export function createFloor(
  plan: HomePlanShape,
  rims: readonly Rim[],
  { brush, camera, frame, light }: PaintTools,
) {
  const bounds = homeBounds(plan);
  const windows = windowsOf(plan);
  const furniture = (plan.furniture ?? []).filter((piece) => !piece.isOnTop);

  /** Fills all rooms, each larger by this much on every side. */
  const fillRooms = (grow: number): void => {
    const { pen } = frame;
    pen.beginPath();
    for (const { box } of plan.rooms) {
      const [a, b, c, d] = box;
      pen.rect(a - grow, b - grow, c - a + 2 * grow, d - b + 2 * grow);
    }
    pen.fill();
  };

  /** Draws the slab under the home and its edges that are seen from here. */
  const drawSlab = (): void => {
    const { pen, paint } = frame;
    const { at } = camera;
    pen.fillStyle = css(paint.slab);
    pen.save();
    brush.layFlat(-SLAB);
    fillRooms(WALL);
    pen.restore();
    for (const rim of rims) {
      if (!isInFront(rim, camera)) continue;
      const [a, b, c, d] = outerEdge(rim);
      fillQuad(pen, css(paint.slab), [at(a, b), at(c, d), at(c, d, -SLAB), at(a, b, -SLAB)]);
    }
  };

  /** Draws the sun that falls through one window. It never leaves the room of that window. */
  const drawSun = ({ line, blind }: PlanWindow): void => {
    const { pen, paint, now } = frame;
    const open = blind ? (now.blinds[blind] ?? 1) : 1;
    const sun = sunShape(plan, line, open);
    if (!sun) return;
    const [a, b, c, d] = sun.room.box;
    const share = paint.sunShare * now.daylight;
    const fall = pen.createLinearGradient(...sun.from, ...sun.to);
    fall.addColorStop(0, css(paint.sun, share));
    fall.addColorStop(1, css(paint.sun, share * (1 - open * 0.75)));
    pen.save();
    pen.beginPath();
    pen.rect(a, b, c - a, d - b);
    pen.clip();
    pen.fillStyle = fall;
    tracePath(pen, sun.points);
    pen.fill();
    pen.restore();
  };

  /** Lays the color of the card over the home, but for these rooms. */
  const drawVeil = (strength: number, free: readonly OpenedRoom[]): void => {
    if (strength < 0.001) return;
    const { pen, paint } = frame;
    const [left, top, right, bottom] = bounds;
    pen.fillStyle = css(paint.card, strength);
    pen.beginPath();
    pen.rect(left, top, right - left, bottom - top);
    for (const { room } of free) {
      const [a, b, c, d] = room.box;
      pen.rect(a, b, c - a, d - b);
    }
    pen.fill("evenodd");
  };

  /**
   * Every open room lays its veil over all the others. Two on the way lie on each other and are thinner than one: the last pass makes up
   * for it, so a room that is no part of the change does not flicker.
   */
  const drawVeils = (): void => {
    const { opened, near } = camera;
    let clear = 1;
    for (const one of opened) {
      drawVeil(one.share * VEIL, [one]);
      clear *= 1 - one.share * VEIL;
    }
    if (opened.length > 1) drawVeil(1 - (1 - near * VEIL) / clear, opened);
  };

  return {
    drawSlab,
    /** Draws the floors with all that lies on them. */
    drawFloor(): void {
      const { pen, paint, now, standing } = frame;
      pen.save();
      brush.layFlat();
      pen.fillStyle = css(paint.floor);
      fillRooms(0);
      light.drawOnFloor();
      if (now.daylight > 0) for (const window of windows) drawSun(window);
      if (standing < 0.99) {
        pen.fillStyle = css(paint.ink, paint.inkShare * (1 - standing));
        for (const { box, corner = CORNER } of furniture) fillBlock(pen, box, corner);
      }
      drawVeils();
      pen.restore();
    },
  };
}

/** The line along the outside of an outer wall, with both its corners. */
function outerEdge({ line: [x0, y0, x1, y1], isFlat, edge }: Rim): Line {
  const out = WALL * edge;
  return isFlat ? [x0 - WALL, y0 + out, x1 + WALL, y1 + out] : [x0 + out, y0 - WALL, x1 + out, y1 + WALL];
}
