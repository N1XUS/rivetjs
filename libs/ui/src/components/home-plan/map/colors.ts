import { gardenPaint } from "@rivetjs/cdk/home-plan";
import type { GardenColors, GardenPaint, HomePlanColors } from "@rivetjs/cdk/home-plan";
import type { Rgb } from "@rivetjs/cdk/light-tone";

import { known } from "../picture/colors.ts";

/** Colors in any form CSS knows; everything else is worked out from them. */
export interface HomeMapColors extends Omit<HomePlanColors, "light">, GardenColors {
  /** Robots, what is chosen, what runs. @default the accent of the theme */
  accent?: string;
}

const NAMES = [
  "card",
  "floor",
  "walls",
  "furniture",
  "grass",
  "leaf",
  "soil",
  "water",
  "accent",
] as const satisfies readonly (keyof HomeMapColors)[];

/** The colors of the app as CSS variables, which the stylesheet and the canvas read. */
export const homeMapColors = (colors: HomeMapColors | undefined): Record<string, string> =>
  Object.fromEntries(
    NAMES.flatMap((name) => (colors?.[name] ? [[`--home-plan-${name}`, colors[name]]] : [])),
  );

/** The names of all plain colors of a garden. */
type GardenPaintName = {
  [name in keyof GardenPaint]: GardenPaint[name] extends Rgb ? name : never;
}[keyof GardenPaint];

/** Gives a color of the garden as two CSS variables, for a light and a dark page. */
export type GardenColor = (name: GardenPaintName) => Record<string, string>;

/** Creates the colors of a garden for both themes. The home itself takes its colors from the stylesheet. */
export function createGardenColor(colors: HomeMapColors | undefined): GardenColor {
  const given = {
    grass: known(colors?.grass),
    leaf: known(colors?.leaf),
    soil: known(colors?.soil),
    water: known(colors?.water),
  };
  const [light, dark] = [gardenPaint(false, given), gardenPaint(true, given)];
  return (name) => ({ "--light": css(light[name]), "--dark": css(dark[name]) });
}

/** Writes a color for CSS. */
const css = (color: Rgb): string => `rgb(${color.map(Math.round).join(" ")})`;
