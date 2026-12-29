import { mixRgb } from "../../light-tone/tone.ts";
import type { Rgb } from "../../light-tone/tone.ts";
import { times, WHITE } from "../colors.ts";

/** The four colors of a garden that an app can choose. The rest is worked out from them. */
export interface GardenColors {
  /** Lawns, and the earth around trees that stand on stone. */
  grass?: string;
  /** Trees, bushes and plants in beds. */
  leaf?: string;
  /** Beds between their rows of plants. */
  soil?: string;
  /** The water in the well. */
  water?: string;
}
/** The names of the colors, as in `--home-plan-grass`. */
export type GardenColorName = keyof GardenColors;

/** Every color of the garden in numbers. */
export interface GardenPaint {
  /** The stone the whole ground is covered with. */
  paving: Rgb;
  /** The side of the ground, seen as its thickness. */
  edge: Rgb;
  /** The darker stripes of a lawn. */
  grass: Rgb;
  /** The lighter stripes of a lawn. */
  stripe: Rgb;
  /** Beds between their rows of plants. */
  soil: Rgb;
  /** The top of a row in a bed. */
  row: Rgb;
  /** The side of a row in a bed. */
  rowSide: Rgb;
  /** Leaves away from the light. */
  leaf: Rgb;
  /** Leaves on the side of the light. */
  leafLit: Rgb;
  /** The trunk of a tree. */
  trunk: Rgb;
  /** The fruit in a tree. */
  fruit: Rgb;
  /** The side of the well. */
  stone: Rgb;
  /** The rim of the well. */
  stoneTop: Rgb;
  /** The water in the well. */
  water: Rgb;
  /** The shadow of the home and of the trees, ready for a canvas. */
  shade: string;
}

/** The look of a garden on a light card. */
const LIGHT: GardenPaint = {
  paving: [236, 236, 238],
  edge: [205, 205, 211],
  grass: [210, 228, 199],
  stripe: [218, 233, 209],
  soil: [223, 206, 186],
  row: [207, 185, 159],
  rowSide: [191, 167, 139],
  leaf: [163, 198, 152],
  leafLit: [189, 216, 179],
  trunk: [171, 150, 128],
  fruit: [224, 142, 95],
  stone: [195, 195, 203],
  stoneTop: [211, 211, 217],
  water: [47, 127, 230],
  shade: "rgba(24,24,27,0.08)",
};
/** The look of a garden on a dark card. */
const DARK: GardenPaint = {
  paving: [38, 38, 43],
  edge: [15, 15, 17],
  grass: [38, 54, 43],
  stripe: [42, 60, 48],
  soil: [56, 47, 39],
  row: [75, 63, 52],
  rowSide: [64, 54, 44],
  leaf: [62, 92, 69],
  leafLit: [78, 113, 86],
  trunk: [100, 86, 74],
  fruit: [201, 138, 90],
  stone: [63, 63, 72],
  stoneTop: [74, 74, 84],
  water: [91, 157, 245],
  shade: "rgba(0,0,0,0.22)",
};
/** Works out the whole look from the colors that are given. */
export function gardenPaint(
  isDark: boolean,
  given: { readonly [name in GardenColorName]?: Rgb | undefined } = {},
): GardenPaint {
  const paint = { ...(isDark ? DARK : LIGHT) };
  const { grass, leaf, soil, water } = given;
  if (grass) {
    paint.grass = grass;
    paint.stripe = mixRgb(grass, WHITE, isDark ? 0.04 : 0.18);
  }
  if (leaf) {
    paint.leaf = leaf;
    paint.leafLit = mixRgb(leaf, WHITE, isDark ? 0.1 : 0.28);
  }
  if (soil) {
    paint.soil = soil;
    paint.row = times(soil, isDark ? 1.3 : 0.9);
    paint.rowSide = times(soil, isDark ? 1.12 : 0.81);
  }
  if (water) paint.water = water;
  return paint;
}
