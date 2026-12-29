import type { Rgb } from "../../light-tone/tone.ts";
import { css } from "../colors.ts";
import type { HomeBrush } from "../painter/types.ts";
import type { Box, Point } from "../plan.ts";
import type { GardenPaint } from "./colors.ts";

/** Fills a box with round corners in the color the pen has. */
export function fillBox(pen: CanvasRenderingContext2D, [a, b, c, d]: Box, corner: number): void {
  pen.beginPath();
  pen.roundRect(a, b, c - a, d - b, corner);
  pen.fill();
}

/** Fills a whole circle in the color the pen has. */
export function fillCircle(pen: CanvasRenderingContext2D, x: number, y: number, radius: number): void {
  pen.beginPath();
  pen.arc(x, y, radius, 0, 7);
  pen.fill();
}

/** How far slices may lie above each other so that nobody sees them, in units. */
export const sliceStep = ({ scale, up }: HomeBrush): number => Math.max(0.7, 1 / (scale * up + 0.01));

/** A low block with round corners, and its colors. */
interface Pile {
  /** The ground it stands on. */
  box: Box;
  /** How round its corners are, in units. */
  corner: number;
  /** How high it is, in units. */
  height: number;
  /** The color of its sides. */
  side: Rgb;
  /** The color of its top. */
  top: Rgb;
}

/** Draws a low block as slices one above the other: rounded shapes without any geometry of their own. */
export function drawPile(brush: HomeBrush, { box, corner, height, side, top }: Pile): void {
  const { pen } = brush;
  pen.fillStyle = css(side);
  const step = sliceStep(brush);
  for (let z = 0; z <= height; z += step) {
    const isTop = z + step > height;
    if (isTop) pen.fillStyle = css(top);
    pen.save();
    brush.layFlat(isTop ? height : z);
    fillBox(pen, box, corner);
    pen.restore();
  }
}

/** Where a crown is and how large, in units. */
interface Crown {
  /** The place of its middle, seen from above. */
  at: Point;
  /** How high the middle of the crown is. */
  height: number;
  /** Half the width of the crown. */
  size: number;
}

/** Draws a crown. It is a circle from any side, lit from the top left. */
export function drawCrown(brush: HomeBrush, { at, height, size }: Crown, paint: GardenPaint): void {
  const { pen, scale } = brush;
  const [p, q] = brush.at(...at, height);
  const radius = size * scale;
  pen.save();
  pen.fillStyle = css(paint.leaf);
  fillCircle(pen, p, q, radius);
  pen.clip();
  pen.fillStyle = css(paint.leafLit);
  fillCircle(pen, p - radius * 0.26, q - radius * 0.3, radius * 0.82);
  pen.restore();
}
