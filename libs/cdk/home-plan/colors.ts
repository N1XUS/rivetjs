// Five colors are yours: card, floor, walls, furniture and light. Everything else on the plan is worked out from them. Whether it counts
// as a light or a dark plan follows the card, not the page.
import { mixRgb, type Rgb } from "../light-tone/tone.ts";

export interface HomePlanColors {
  /** What the plan lies on. */
  card?: string;
  floor?: string;
  walls?: string;
  furniture?: string;
  /** Lamps that have no color of their own. */
  light?: string;
}
export type HomePlanColorName = keyof HomePlanColors;

/** What is drawn, in numbers, so that one look can turn into another. */
export interface Paint {
  /** 0: light, 1: dark. */
  dark: number;
  card: Rgb;
  floor: Rgb;
  /** Wall seen from above, from the side, and from the side in full light. */
  cap: Rgb;
  side: Rgb;
  lit: Rgb;
  slab: Rgb;
  /** Furniture, and furniture in full light. */
  body: Rgb;
  warm: Rgb;
  /** Light on the floor and how strong it is. */
  lamp: Rgb;
  lampShare: number;
  dot: Rgb;
  off: Rgb;
  lost: Rgb;
  sun: Rgb;
  sunShare: number;
  glass: Rgb;
  glassShare: number;
  /** Furniture on the flat plan and the wire of a lamp: ink with this much strength. */
  ink: Rgb;
  inkShare: number;
  wireShare: number;
}

const LIGHT: Paint = {
  dark: 0,
  card: [255, 255, 255],
  floor: [221, 221, 225],
  cap: [102, 102, 111],
  side: [186, 186, 195],
  lit: [255, 238, 206],
  slab: [169, 169, 178],
  body: [203, 203, 210],
  warm: [246, 226, 190],
  lamp: [255, 240, 206],
  lampShare: 1,
  dot: [224, 138, 0],
  off: [139, 139, 149],
  lost: [214, 38, 60],
  sun: [255, 250, 232],
  sunShare: 0.95,
  glass: [91, 156, 240],
  glassShare: 0.35,
  ink: [24, 24, 27],
  inkShare: 0.075,
  wireShare: 0.2,
};
const DARK: Paint = {
  dark: 1,
  card: [25, 25, 28],
  floor: [35, 35, 40],
  cap: [93, 93, 104],
  side: [52, 52, 59],
  lit: [206, 146, 84],
  slab: [15, 15, 17],
  body: [58, 58, 66],
  warm: [172, 124, 76],
  lamp: [255, 186, 104],
  lampShare: 0.62,
  dot: [255, 241, 220],
  off: [119, 119, 127],
  lost: [244, 101, 122],
  sun: [255, 214, 158],
  sunShare: 0.34,
  glass: [158, 199, 255],
  glassShare: 0.3,
  ink: [255, 255, 255],
  inkShare: 0.075,
  wireShare: 0.22,
};

const WHITE: Rgb = [255, 255, 255];
export const times = (color: Rgb, by: number): Rgb => [color[0] * by, color[1] * by, color[2] * by];
/** Light text belongs on it. */
export const isDark = ([r, g, b]: Rgb): boolean => (r * 0.3 + g * 0.59 + b * 0.11) / 255 < 0.45;

/** The whole look from the colors that are given. */
export function homePaint(card: Rgb, given: { readonly [name in Exclude<HomePlanColorName, "card">]?: Rgb | undefined }): Paint {
  const dark = isDark(card);
  const paint: Paint = { ...(dark ? DARK : LIGHT), card };
  const { floor, walls, furniture, light } = given;
  if (floor) paint.floor = floor;
  if (walls) {
    paint.side = walls;
    paint.cap = dark ? mixRgb(walls, WHITE, 0.2) : times(walls, 0.62);
    paint.slab = times(walls, dark ? 0.34 : 0.86);
  }
  if (furniture) paint.body = furniture;
  if (light) {
    paint.lamp = dark ? light : mixRgb(light, WHITE, 0.55);
    paint.dot = dark ? mixRgb(light, WHITE, 0.7) : times(light, 0.86);
  }
  if (light || walls) paint.lit = mixRgb(paint.side, dark ? times(paint.lamp, 0.81) : paint.lamp, 0.62);
  if (light || furniture) paint.warm = mixRgb(paint.body, dark ? times(paint.lamp, 0.75) : paint.lamp, 0.6);
  return paint;
}

/** Between two looks. */
export function mixPaint(a: Paint, b: Paint, share: number): Paint {
  const mixed: Record<string, number | Rgb> = {};
  for (const key of Object.keys(b) as (keyof Paint)[]) {
    const from = a[key];
    const to = b[key];
    mixed[key] = typeof to === "number" ? (from as number) + (to - (from as number)) * share : mixRgb(from as Rgb, to, share);
  }
  return mixed as unknown as Paint;
}

export const css = (color: Rgb, share = 1): string => `rgba(${Math.round(color[0])},${Math.round(color[1])},${Math.round(color[2])},${share})`;
