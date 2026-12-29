import type { Paint } from "../colors.ts";
import type { Camera } from "./camera.ts";
import type { HomeBrush, HomeMoment } from "./types.ts";

/** What holds for the picture that is drawn now. One object for the life of the painter: it is written for every picture. */
export interface PaintFrame {
  /** The 2D context of the picture. */
  pen: CanvasRenderingContext2D;
  /** The colors of the picture. */
  paint: Paint;
  /** Everything that moves, as it is in this picture. */
  now: HomeMoment;
  /** How far the home stands up, never past 0 and 1. */
  standing: number;
}

/** Creates the frame before there is a picture. Nothing may read it until `ground` has filled it. */
export const createFrame = (): PaintFrame => ({
  pen: undefined!,
  paint: undefined!,
  now: undefined!,
  standing: 0,
});

/** Creates the brush that draws in units of the plan, for additions and for the painter itself. */
export function createBrush(frame: PaintFrame, camera: Camera): HomeBrush {
  const brush: HomeBrush = {
    get pen() {
      return frame.pen;
    },
    get scale() {
      return camera.scale;
    },
    get up() {
      return camera.up;
    },
    at: camera.at,
    layFlat(z = 0) {
      const { cos, sin, flat, scale } = camera;
      const [x, y] = camera.at(0, 0, z);
      frame.pen.transform(cos * scale, sin * flat * scale, -sin * scale, cos * flat * scale, x, y);
    },
  };
  return brush;
}
