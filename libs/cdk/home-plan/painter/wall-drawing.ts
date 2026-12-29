import { mixRgb } from "../../light-tone/tone.ts";
import type { Rgb } from "../../light-tone/tone.ts";
import { css, times } from "../colors.ts";
import { openPart } from "../light-shape.ts";
import { mix } from "../numbers.ts";
import type { Point } from "../plan.ts";
import type { PaintTools } from "./painter.ts";
import type { Reach } from "./lamp-masks.ts";
import { fillQuad, strokeLine } from "./shapes.ts";
import { isInFront } from "./things.ts";
import type { Thing } from "./things.ts";
import { heightOf } from "./wall-height.ts";
import type { PlanWindow, WallPiece } from "./walls.ts";

/** Glass begins at this height. */
const SILL = 11;

/** One of the four sides of a piece that stands. */
interface PieceSide {
  /** The corner on the floor it starts at. */
  readonly from: Point;
  /** The corner on the floor it ends at. */
  readonly to: Point;
  /** The light at both corners. `false` for the short ends, which no lamp lights. */
  readonly reaches: readonly [Reach, Reach] | false;
  /** How bright this side is besides the light, 1 for the color of the wall. */
  readonly brightness: number;
}

/** How a piece looks at this moment. */
interface WallLook {
  /** How high the piece stands, in units. */
  readonly top: number;
  /** The color of its top side. */
  readonly cap: string;
  /** How far it has stepped back for another room, 0 to 1. */
  readonly away: number;
}

/** Turns the pieces of the walls into things that draw themselves. `lightIn` tells how bright rooms are seen from outside. */
export function createWallThings(
  pieces: readonly WallPiece[],
  tools: PaintTools,
  lightIn: (rooms: readonly string[]) => number,
): Thing[] {
  const { camera, frame, light } = tools;

  /** The color of a side of a wall, `share` of the way from its own color to the one in light. */
  const sideColor = (share: number, brightness: number, lit: Rgb): string =>
    css(mixRgb(times(frame.paint.side, brightness), times(lit, brightness), share));

  /** Fills a side with the light at both its ends, one color when they are about the same. */
  const shine = (
    reaches: readonly [Reach, Reach],
    brightness: number,
    from: Point,
    to: Point,
  ): string | CanvasGradient => {
    const [a, b] = [light.glow(reaches[0]), light.glow(reaches[1])];
    const lit = light.litWall(reaches[0]);
    if (Math.abs(a - b) < 0.015) return sideColor((a + b) / 2, brightness, lit);
    const across = frame.pen.createLinearGradient(from[0], from[1], to[0], to[1]);
    across.addColorStop(0, sideColor(a, brightness, lit));
    across.addColorStop(1, sideColor(b, brightness, light.litWall(reaches[1])));
    return across;
  };

  /** Draws one side of a piece. */
  const drawSide = ({ from: a, to: b, reaches, brightness }: PieceSide, height: number): void => {
    const [from, to] = [camera.at(a[0], a[1]), camera.at(b[0], b[1])];
    const fill = reaches ? shine(reaches, brightness, from, to) : sideColor(0, brightness, frame.paint.lit);
    fillQuad(frame.pen, fill, [from, to, camera.at(b[0], b[1], height), camera.at(a[0], a[1], height)]);
  };

  /** Draws the two sides that are seen from here. */
  const drawSides = ({ corners: [a, b, c, d], isFlat, low, high }: WallPiece, height: number): void => {
    if (height <= 0 || camera.up < 0.01) return;
    const { cos, sin } = camera;
    if (cos > 0) drawSide({ from: d, to: c, reaches: isFlat && high, brightness: 0.95 }, height);
    else drawSide({ from: a, to: b, reaches: isFlat && low, brightness: 0.95 }, height);
    if (sin > 0) drawSide({ from: b, to: c, reaches: !isFlat && high, brightness: 1.03 }, height);
    else if (sin < 0) drawSide({ from: a, to: d, reaches: !isFlat && low, brightness: 1.03 }, height);
  };

  /** Draws the top of a wall, seen from above. */
  const drawTop = ({ corners: [a, b, c, d] }: WallPiece, height: number, color: string): void => {
    const { at } = camera;
    fillQuad(frame.pen, color, [
      at(a[0], a[1], height),
      at(b[0], b[1], height),
      at(c[0], c[1], height),
      at(d[0], d[1], height),
    ]);
  };

  /** Fills a part of the middle of a wall, from one height to another. */
  const drawPane = ({ line: [x0, y0, x1, y1] }: WallPiece, color: string, from: number, to: number): void => {
    const { at } = camera;
    fillQuad(frame.pen, color, [at(x0, y0, from), at(x1, y1, from), at(x1, y1, to), at(x0, y0, to)]);
  };

  /** The color of a window seen from outside: it shows the light behind it. */
  const glassFromOutside = ({ rooms }: WallPiece, share: number): Rgb => {
    const { dark, dot, glass, lamp, side } = frame.paint;
    const dull = mixRgb(glass, mixRgb(side, glass, 0.5), share);
    return mixRgb(dull, mixRgb(lamp, dot, 0.3 * (1 - dark)), share * Math.min(1, lightIn(rooms) * 1.5));
  };

  /** Draws the glass of a window that stands. */
  const drawGlass = (piece: WallPiece, sill: number, top: number): void => {
    const { pen, paint, now } = frame;
    const strength = pen.globalAlpha;
    const outside = now.closed && isInFront(piece, camera) ? now.closed : 0;
    pen.globalAlpha = strength * mix(paint.glassShare, 1, outside);
    drawPane(piece, css(outside ? glassFromOutside(piece, outside) : paint.glass), sill, top);
    pen.globalAlpha = strength;
  };

  /** Draws the blind, which comes down from the top of the wall. */
  const drawBlind = (piece: WallPiece, sill: number, top: number, open: number): void => {
    const hem = mix(top, sill, 1 - open);
    if (top - hem <= 0.4) return;
    const reach = piece.high[0];
    const color = mixRgb(times(frame.paint.side, 1.12), light.litWall(reach), light.glow(reach) * 0.8);
    drawPane(piece, css(color), hem, top);
  };

  /** Whether this piece lies in the part of its window that the blind leaves open. */
  const isOpenAt = ({ middle: [x, y], isFlat }: WallPiece, window: PlanWindow, open: number): boolean => {
    const [a, b, c, d] = openPart(window.line, open);
    return isFlat ? x > Math.min(a, c) && x < Math.max(a, c) : y > Math.min(b, d) && y < Math.max(b, d);
  };

  /** Draws a piece of an open window as it is seen from above: glass in the middle of the wall. */
  const drawFlatGlass = (piece: WallPiece, top: number, away: number): void => {
    const { pen, paint, standing } = frame;
    const [x0, y0, x1, y1] = piece.line;
    const strength = pen.globalAlpha;
    pen.globalAlpha = strength * (1 - standing) * (1 - away);
    drawTop(piece, top, css(paint.card));
    pen.strokeStyle = css(paint.glass);
    pen.lineWidth = 1.6 * camera.scale;
    strokeLine(pen, camera.at(x0, y0, top), camera.at(x1, y1, top));
    pen.globalAlpha = strength;
  };

  /** Draws a piece with a window in it: the wall up to the sill, the glass, the blind. */
  const drawWindow = (piece: WallPiece, window: PlanWindow, { top, cap, away }: WallLook): void => {
    const { now } = frame;
    const open = window.blind ? (now.blinds[window.blind] ?? 1) : 1;
    const sill = Math.min(top, SILL);
    drawSides(piece, sill);
    drawTop(piece, sill, cap);
    if (top - sill > 1 && camera.up > 0.01) {
      drawGlass(piece, sill, top);
      drawBlind(piece, sill, top, open);
      drawTop(piece, top, cap);
    }
    if (now.stand < 0.99 && isOpenAt(piece, window, open)) drawFlatGlass(piece, top, away);
  };

  /** Draws a piece of a wall. It gets the color of the card, not less strength, when another room is open. */
  const drawWall = (piece: WallPiece): void => {
    const { paint, now } = frame;
    const away = 1 - camera.fade(piece.rooms);
    const top = heightOf(piece, camera, now);
    const cap = css(away ? mixRgb(paint.cap, paint.card, away) : paint.cap);
    if (piece.window) return drawWindow(piece, piece.window, { top, cap, away });
    drawSides(piece, top);
    drawTop(piece, top, cap);
  };

  return pieces.map((piece): Thing => ({
    rooms: piece.rooms,
    ground: piece.ground,
    wall: piece,
    /** Draws the piece as high as it stands now. */
    draw: () => drawWall(piece),
  }));
}
