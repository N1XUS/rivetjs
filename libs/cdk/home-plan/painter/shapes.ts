import type { Box, Point } from "../plan.ts";

/** Fills a rounded box in the units the pen has now. */
export function fillBlock(pen: CanvasRenderingContext2D, [a, b, c, d]: Box, corner: number): void {
  pen.beginPath();
  pen.roundRect(a, b, c - a, d - b, corner);
  pen.fill();
}

/** Four corners in pixels, one after the other around the shape. */
type Corners = readonly [Point, Point, Point, Point];

/** Fills a shape with four corners, such as one side of a wall. */
export function fillQuad(
  pen: CanvasRenderingContext2D,
  fill: string | CanvasGradient,
  [a, b, c, d]: Corners,
): void {
  pen.fillStyle = fill;
  pen.beginPath();
  pen.moveTo(a[0], a[1]);
  pen.lineTo(b[0], b[1]);
  pen.lineTo(c[0], c[1]);
  pen.lineTo(d[0], d[1]);
  pen.fill();
}

/** Draws a straight line in the color and width the pen has now. */
export function strokeLine(pen: CanvasRenderingContext2D, from: Point, to: Point): void {
  pen.beginPath();
  pen.moveTo(from[0], from[1]);
  pen.lineTo(to[0], to[1]);
  pen.stroke();
}

/** Lays a closed path through all points, ready to be filled. */
export function tracePath(pen: CanvasRenderingContext2D, points: readonly Point[]): void {
  pen.beginPath();
  points.forEach(([x, y], i) => (i ? pen.lineTo(x, y) : pen.moveTo(x, y)));
  pen.closePath();
}
