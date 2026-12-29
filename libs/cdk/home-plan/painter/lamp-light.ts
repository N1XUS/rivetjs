import { clamp } from "../../gestures/utils.ts";
import { colorAlong, mixRgb } from "../../light-tone/tone.ts";
import type { Rgb } from "../../light-tone/tone.ts";
import { css, times, WHITE } from "../colors.ts";
import { FINE, createLightPicture } from "./lamp-masks.ts";
import type { LampMask, Reach } from "./lamp-masks.ts";
import type { PaintFrame } from "./frame.ts";

/** The picture of light of one lamp in the color it has now. */
interface TintedLight extends LampMask {
  /** The light in color, drawn on the floor. */
  readonly tint: HTMLCanvasElement;
  /** What the tint was made of, to notice when it has to be made again. */
  madeOf: string;
}

/** The light of all lamps in the picture that is drawn now. */
export interface LampsLight {
  /** Strength of every lamp as it is drawn, in the order of the plan. */
  readonly power: readonly number[];
  /** Reads how strong the lamps are in this picture, and colors their light again where that has changed. */
  begin(): void;
  /** Lays the light on the floor. The pen draws in units of the plan. */
  drawOnFloor(): void;
  /** How strong the light at a place is, 0 to 1. */
  glow(reach: Reach): number;
  /** The color that light gives a wall: every lamp that reaches it, by its share. */
  litWall(reach: Reach): Rgb;
  /** The color that light gives a piece of furniture: every lamp that reaches it, by its share. */
  litBody(reach: Reach): Rgb;
}

/** Creates the light of the lamps of one plan from the pictures that were made for them. */
export function createLampsLight(page: Document, masks: readonly LampMask[], frame: PaintFrame): LampsLight {
  const lights = masks.map((mask): TintedLight => ({
    ...mask,
    tint: createLightPicture(page, mask.box),
    madeOf: "",
  }));
  const power = lights.map(() => 0);
  let hasColors = false;

  /** Makes a color of the light a plan of any brightness can show: on a light one the floor is bright already. */
  const paler = (color: Rgb): Rgb => mixRgb(color, WHITE, 0.4 * (1 - frame.paint.dark));

  /** What fills the light: one color, or all colors of the lamp across it. */
  const fillOf = (
    light: TintedLight,
    pen: CanvasRenderingContext2D,
    colors: readonly Rgb[],
  ): CanvasGradient => {
    const { lamp, box } = light;
    const [x, y] = [(lamp.at[0] - box[0]) * FINE, (lamp.at[1] - box[1]) * FINE];
    const far = lamp.reach * FINE;
    const across = pen.createLinearGradient(x - far * 0.5, y - far * 0.25, x + far * 0.5, y + far * 0.25);
    colors.forEach((color, i) =>
      across.addColorStop(colors.length > 1 ? i / (colors.length - 1) : 0, css(paler(color))),
    );
    return across;
  };

  /** Colors the picture of a lamp, when its colors or the look of the plan have changed. */
  const tint = (light: TintedLight, colors: readonly Rgb[] | undefined, version: number): void => {
    const { paint } = frame;
    const madeOf = colors ? `${version} ${paint.dark}` : paint.lamp.join();
    if (light.madeOf === madeOf) return;
    light.madeOf = madeOf;
    const pen = light.tint.getContext("2d")!;
    pen.globalCompositeOperation = "copy";
    pen.drawImage(light.picture, 0, 0);
    pen.globalCompositeOperation = "source-in";
    pen.fillStyle = colors ? fillOf(light, pen, colors) : css(paint.lamp);
    pen.fillRect(0, 0, light.tint.width, light.tint.height);
  };

  /** The color a wall gets from a light of its own color. */
  const wallColor = (light: Rgb): Rgb => {
    const { dark, side } = frame.paint;
    return mixRgb(side, mixRgb(mixRgb(light, WHITE, 0.34), times(light, 0.81), dark), 0.74);
  };
  /** The color a piece of furniture gets from a light of its own color. */
  const bodyColor = (light: Rgb): Rgb => {
    const { body, dark } = frame.paint;
    return mixRgb(body, mixRgb(mixRgb(light, WHITE, 0.34), times(light, 0.74), dark), 0.64);
  };

  /** Mixes what all lamps give, `base` for those without a color of their own. */
  const mixLight = ({ by, along }: Reach, base: Rgb, lit: (light: Rgb) => Rgb): Rgb => {
    if (!hasColors) return base;
    let sum = 0;
    let [r, g, b] = [0, 0, 0];
    for (let n = 0; n < by.length; n++) {
      const share = by[n]! * power[n]!;
      if (!share) continue;
      const { colors } = frame.now.lamps[lights[n]!.lamp.id]!;
      const color = colors ? lit(colorAlong(colors, along[n]!)) : base;
      r += color[0] * share;
      g += color[1] * share;
      b += color[2] * share;
      sum += share;
    }
    return sum ? [r / sum, g / sum, b / sum] : base;
  };

  const light: LampsLight = {
    power,
    begin() {
      hasColors = false;
      lights.forEach((light, n) => {
        const { level, colors, version } = frame.now.lamps[light.lamp.id]!;
        power[n] = 0;
        if (level <= 0.004) return;
        if (colors) hasColors = true;
        tint(light, colors, version);
        power[n] = level ** 0.75;
      });
    },
    drawOnFloor() {
      const { pen, paint } = frame;
      lights.forEach(({ box: [a, b, c, d], tint: picture }, n) => {
        if (!power[n]) return;
        pen.globalAlpha = clamp(power[n]! * paint.lampShare, 0, 1);
        pen.drawImage(picture, a, b, c - a, d - b);
      });
      pen.globalAlpha = 1;
    },
    glow({ by }) {
      let sum = 0;
      for (let n = 0; n < by.length; n++) sum += by[n]! * power[n]!;
      return Math.min(1, sum);
    },
    litWall: (reach) => mixLight(reach, frame.paint.lit, wallColor),
    litBody: (reach) => mixLight(reach, frame.paint.warm, bodyColor),
  };
  return light;
}
