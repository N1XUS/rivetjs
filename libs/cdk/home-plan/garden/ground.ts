import { css } from "../colors.ts";
import type { HomeBrush } from "../painter/types.ts";
import { isIn } from "../plan.ts";
import type { Box, GardenShape, GardenZone } from "../plan.ts";
import type { GardenPaint } from "./colors.ts";
import { fillBox, fillCircle, sliceStep } from "./shapes.ts";

/** How thick the ground is, in units. */
const THICK = 9;
/** How round the corners of the ground are. */
const CORNER = 16;
/** How wide a stripe of the lawn is, in units. */
const STRIPE = 24;

/** Draws all that lies in the garden: the ground, the zones and the shadows. */
export function drawGround(
  brush: HomeBrush,
  { lot, zones, trees = [] }: GardenShape,
  home: Box,
  paint: GardenPaint,
): void {
  const { pen } = brush;
  drawEdge(brush, lot, paint);
  pen.save();
  brush.layFlat();
  pen.fillStyle = css(paint.paving);
  fillBox(pen, lot, CORNER);
  for (const zone of zones) drawZone(pen, zone, paint);
  // A tree that stands on stone has some earth around it.
  pen.fillStyle = css(paint.grass);
  for (const { at, size } of trees) {
    if (!zones.some(({ box }) => isIn(box, ...at))) fillCircle(pen, ...at, size * 0.82);
  }
  pen.fillStyle = paint.shade;
  for (const { at, size } of trees) {
    pen.beginPath();
    pen.ellipse(at[0] + size * 0.5, at[1] + size * 0.35, size * 1.05, size * 0.95, 0, 0, 7);
    pen.fill();
  }
  fillShadow(pen, home);
  pen.restore();
}

/** Draws the side of the ground as slices below it. */
function drawEdge(brush: HomeBrush, lot: Box, paint: GardenPaint): void {
  const { pen } = brush;
  pen.fillStyle = css(paint.edge);
  const step = sliceStep(brush);
  for (let z = -THICK; z < 0; z += step) {
    pen.save();
    brush.layFlat(z);
    fillBox(pen, lot, CORNER);
    pen.restore();
  }
}

/** Draws a lawn with its stripes, or the soil of a bed. */
function drawZone(pen: CanvasRenderingContext2D, { box, kind }: GardenZone, paint: GardenPaint): void {
  const [a, b, c, d] = box;
  pen.save();
  pen.beginPath();
  pen.roundRect(a, b, c - a, d - b, 10);
  pen.clip();
  pen.fillStyle = css(kind === "bed" ? paint.soil : paint.grass);
  pen.fillRect(a, b, c - a, d - b);
  if (kind !== "bed") {
    pen.fillStyle = css(paint.stripe);
    for (let x = a; x < c; x += 2 * STRIPE) pen.fillRect(x, b, STRIPE, d - b);
  }
  pen.restore();
}

/** Fills the shadow of the home, to the right of it and in front. */
function fillShadow(pen: CanvasRenderingContext2D, [a, b, c, d]: Box): void {
  pen.beginPath();
  pen.moveTo(c, b);
  pen.lineTo(c + 14, b + 12);
  pen.lineTo(c + 14, d + 14);
  pen.lineTo(a + 14, d + 14);
  pen.lineTo(a, d);
  pen.lineTo(c, d);
  pen.fill();
}
