import { clamp } from "../../gestures/utils.ts";
import { mixRgb } from "../../light-tone/tone.ts";
import { css, times } from "../colors.ts";
import { middleOf } from "../plan.ts";
import type { HomeFurniture, HomePlanShape } from "../plan.ts";
import type { Reach } from "./lamp-masks.ts";
import type { PaintTools } from "./painter.ts";
import { fillBlock } from "./shapes.ts";
import { roomsNear, topUnder } from "./things.ts";
import type { Thing } from "./things.ts";

/** A corner of furniture is this round, in units, unless the plan says something else. */
export const CORNER = 4;

/**
 * Turns the furniture of a plan into things that draw themselves standing. On the flat plan the floor shows them. `reaches` tells what
 * light gets to the middle of each piece.
 */
export function createFurniture(
  plan: HomePlanShape,
  { brush, camera, frame, light }: PaintTools,
  reaches: readonly Reach[],
): Thing[] {
  const furniture = plan.furniture ?? [];

  /** Fills the outline of a piece at one height. */
  const drawSlice = (piece: HomeFurniture, height: number): void => {
    frame.pen.save();
    brush.layFlat(height);
    fillBlock(frame.pen, piece.box, piece.corner ?? CORNER);
    frame.pen.restore();
  };

  /** Draws a piece as slices one above the other: rounded corners without any geometry of their own. */
  const drawPiece = (piece: HomeFurniture, reached: Reach, base: number): void => {
    const { now, paint, pen, standing } = frame;
    if (standing <= 0.01) return;
    const lit = light.glow(reached) * 0.9;
    const warm = light.litBody(reached);
    const shade = piece.shade ?? 1;
    const aside = now.aside ?? 0;
    const tallness = standing * (now.tallness ?? 1) * (1 - 0.96 * aside);
    const top = piece.height * tallness;
    const strength = pen.globalAlpha;

    pen.globalAlpha = strength * clamp(standing * 1.6, 0, 1) * (1 - 0.72 * aside);
    pen.fillStyle = css(mixRgb(times(paint.body, 0.86 * shade), times(warm, 0.86), lit));
    const step = Math.max(0.8, 1 / (camera.scale * camera.up + 0.01));
    for (let height = base * tallness; height < top; height += step) drawSlice(piece, height);
    pen.fillStyle = css(mixRgb(times(paint.body, shade), warm, lit));
    drawSlice(piece, top);
    pen.globalAlpha = strength;
  };

  return furniture.map((piece, i): Thing => {
    const [x, y] = middleOf(piece.box);
    const reached = reaches[i]!;
    const base = piece.isOnTop ? topUnder(furniture, x, y) : 0;
    return {
      rooms: roomsNear(plan, x, y, 0),
      ground: piece.box,
      /** Draws the piece as high as the home stands. */
      draw: () => drawPiece(piece, reached, base),
    };
  });
}
