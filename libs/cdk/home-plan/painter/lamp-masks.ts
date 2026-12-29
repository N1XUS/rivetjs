import { clamp } from "../../gestures/utils.ts";
import { LIGHT_FALL, lampPoints, lightShape } from "../light-shape.ts";
import type { Box, HomeLamp, HomePlanShape } from "../plan.ts";
import { tracePath } from "./shapes.ts";

/** Pixels per unit in the pictures of light. */
export const FINE = 2;
/** Many lamps side by side stand for one lamp with a size, which makes soft edges. */
const LAMPS = 32;

/** The light one lamp gives the floor, as a picture that is made once. Afterwards only its strength and its color change. */
export interface LampMask {
  /** The lamp the light comes from. */
  readonly lamp: HomeLamp;
  /** The part of the plan the picture covers. */
  readonly box: Box;
  /** The light in white: how much of it reaches a place is how solid the pixel is. */
  readonly picture: HTMLCanvasElement;
}

/** What reaches one point of the plan, a number for every lamp. */
export interface Reach {
  /** How much of the light of each lamp arrives, 0 to 1. */
  readonly by: Float32Array;
  /** Which part of the colors of each lamp arrives, 0 to 1. */
  readonly along: Float32Array;
}

/** Creates an empty canvas for a part of the plan. */
export function createLightPicture(page: Document, [a, b, c, d]: Box): HTMLCanvasElement {
  const canvas = page.createElement("canvas");
  canvas.width = Math.max(1, (c - a) * FINE);
  canvas.height = Math.max(1, (d - b) * FINE);
  return canvas;
}

/** Draws the light of one lamp: rays from the lamp to every end of a wall give the lit shape. */
export function drawLampMask(page: Document, plan: HomePlanShape, bounds: Box, lamp: HomeLamp): LampMask {
  const [x, y] = lamp.at;
  const around = lamp.reach + 6;
  const box: Box = [
    Math.floor(Math.max(bounds[0], x - around)),
    Math.floor(Math.max(bounds[1], y - around)),
    Math.ceil(Math.min(bounds[2], x + around)),
    Math.ceil(Math.min(bounds[3], y + around)),
  ];
  const picture = createLightPicture(page, box);
  const pen = picture.getContext("2d", { willReadFrequently: true })!;
  pen.setTransform(FINE, 0, 0, FINE, -box[0] * FINE, -box[1] * FINE);
  pen.globalCompositeOperation = "lighter";
  for (const point of lampPoints(plan, lamp, LAMPS)) {
    const glow = pen.createRadialGradient(...point, 0, ...point, lamp.reach);
    for (const [place, strength] of LIGHT_FALL)
      glow.addColorStop(place, `rgba(255,255,255,${strength / LAMPS})`);
    pen.fillStyle = glow;
    tracePath(pen, lightShape(plan.walls, ...point));
    pen.fill();
  }
  return { lamp, box, picture };
}

/** Reads the pictures of light once and tells for any point what reaches it. Let go of the result when all points are read. */
export function readLampMasks(masks: readonly LampMask[], bounds: Box): (x: number, y: number) => Reach {
  const pixels = masks.map(({ picture }) =>
    picture.getContext("2d")!.getImageData(0, 0, picture.width, picture.height),
  );
  return (x, y) => {
    const by = new Float32Array(masks.length);
    const along = new Float32Array(masks.length);
    masks.forEach(({ lamp, box }, n) => {
      const { data, width, height } = pixels[n]!;
      const px = Math.round((clamp(x, bounds[0], bounds[2]) - box[0]) * FINE);
      const py = Math.round((clamp(y, bounds[1], bounds[3]) - box[1]) * FINE);
      if (px >= 0 && py >= 0 && px < width && py < height) by[n] = data[(py * width + px) * 4 + 3]! / 255;
      along[n] = clamp(((x - lamp.at[0]) * 0.8 + (y - lamp.at[1]) * 0.4) / lamp.reach + 0.5, 0, 1);
    });
    return { by, along };
  };
}
