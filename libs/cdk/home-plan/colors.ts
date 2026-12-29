import { mixRgb } from "../light-tone/tone.ts";
import type { Rgb } from "../light-tone/tone.ts";

/** The five colors of a plan that an app can choose. Everything else on it is worked out from them. */
export interface HomePlanColors {
  /** What the plan lies on. It also decides whether the plan is a light or a dark one. */
  card?: string;
  /** The floor of every room. */
  floor?: string;
  /** The sides of the walls. Their tops and the slab follow. */
  walls?: string;
  /** Furniture that no lamp lights. */
  furniture?: string;
  /** Lamps that have no color of their own. */
  light?: string;
}
/** The names of the colors, as in `--home-plan-card`. */
export type HomePlanColorName = keyof HomePlanColors;

/** Every color of a picture in numbers, so that one look can turn into another. */
export interface Paint {
  /** Whether the plan is a dark one: 0 is light, 1 dark. In between while the look changes. */
  dark: number;
  /** What the plan lies on. */
  card: Rgb;
  /** The floor where no light is. */
  floor: Rgb;
  /** A wall seen from above. */
  cap: Rgb;
  /** A wall seen from the side. */
  side: Rgb;
  /** A wall from the side in full light. */
  lit: Rgb;
  /** The slab below the floor. */
  slab: Rgb;
  /** Furniture where no light is. */
  body: Rgb;
  /** Furniture in the full light of a lamp. */
  warm: Rgb;
  /** The light of a lamp on the floor. */
  lamp: Rgb;
  /** How strong the light on the floor is. */
  lampShare: number;
  /** The dot of a lamp that is on. */
  dot: Rgb;
  /** The ring of a lamp that is off. */
  off: Rgb;
  /** The ring of a device that did not answer. */
  lost: Rgb;
  /** The light of the sun on the floor. */
  sun: Rgb;
  /** How strong the light of the sun is. */
  sunShare: number;
  /** The glass of the windows. */
  glass: Rgb;
  /** How strong the glass of a window that stands is. */
  glassShare: number;
  /** Furniture on the flat plan and the wire of a lamp, drawn thinly. */
  ink: Rgb;
  /** How strong the ink of furniture on the flat plan is. */
  inkShare: number;
  /** How strong the ink of the wire of a lamp is. */
  wireShare: number;
}

/** The look of a plan on a light card. */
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
/** The look of a plan on a dark card. */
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

/** Pure white, to make other colors paler. */
export const WHITE: Rgb = [255, 255, 255];

/** Makes a color darker (below 1) or lighter (above 1). */
export const times = (color: Rgb, by: number): Rgb => [color[0] * by, color[1] * by, color[2] * by];

/** Whether a color is so dark that light text belongs on it. */
export const isDark = ([r, g, b]: Rgb): boolean => (r * 0.3 + g * 0.59 + b * 0.11) / 255 < 0.45;

/** A color as a canvas and CSS take it, with a strength from 0 to 1. */
export const css = (color: Rgb, share = 1): string =>
  `rgba(${Math.round(color[0])},${Math.round(color[1])},${Math.round(color[2])},${share})`;

/** The colors an app has chosen, in numbers. */
type GivenColors = { readonly [name in Exclude<HomePlanColorName, "card">]?: Rgb | undefined };

/** Works out the whole look from the colors that are given. Light or dark follows the card, not the page. */
export function homePaint(card: Rgb, given: GivenColors): Paint {
  const dark = isDark(card);
  const paint: Paint = { ...(dark ? DARK : LIGHT), card };
  const { floor, walls, furniture, light } = given;
  if (floor) paint.floor = floor;
  if (walls) Object.assign(paint, wallColors(walls, dark));
  if (furniture) paint.body = furniture;
  if (light) Object.assign(paint, lampColors(light, dark));
  // A dark home takes the light of its lamps a little darker on everything that stands.
  if (light || walls) paint.lit = mixRgb(paint.side, dark ? times(paint.lamp, 0.81) : paint.lamp, 0.62);
  if (light || furniture) paint.warm = mixRgb(paint.body, dark ? times(paint.lamp, 0.75) : paint.lamp, 0.6);
  return paint;
}

/** The sides and the top of the walls and the slab below them, from one color. */
const wallColors = (walls: Rgb, dark: boolean): Pick<Paint, "side" | "cap" | "slab"> => ({
  side: walls,
  cap: dark ? mixRgb(walls, WHITE, 0.2) : times(walls, 0.62),
  slab: times(walls, dark ? 0.34 : 0.86),
});

/** The light on the floor and the dot of a lamp, from one color. */
const lampColors = (light: Rgb, dark: boolean): Pick<Paint, "lamp" | "dot"> => ({
  lamp: dark ? light : mixRgb(light, WHITE, 0.55),
  dot: dark ? mixRgb(light, WHITE, 0.7) : times(light, 0.86),
});

/** Mixes two looks, for a change of theme that fades. */
export function mixPaint(a: Paint, b: Paint, share: number): Paint {
  const mixed: Record<string, number | Rgb> = {};
  for (const key of Object.keys(b) as (keyof Paint)[]) {
    const from = a[key];
    const to = b[key];
    mixed[key] =
      typeof to === "number"
        ? (from as number) + (to - (from as number)) * share
        : mixRgb(from as Rgb, to, share);
  }
  return mixed as unknown as Paint;
}
