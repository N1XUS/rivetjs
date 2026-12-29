import { homePaint } from "@rivetjs/cdk/home-plan";
import type { HomePlanColors, Paint } from "@rivetjs/cdk/home-plan";
import { rgbOf } from "@rivetjs/cdk/light-tone";
import type { Rgb } from "@rivetjs/cdk/light-tone";

/** White in numbers, the card of a light page. */
export const WHITE: Rgb = [255, 255, 255];
const DARK_CARD: Rgb = [25, 25, 28];

/** Writes a color for CSS, `share` of it. */
export const rgba = (color: Rgb, share = 1): string =>
  `rgb(${color.map(Math.round).join(" ")} / ${+share.toFixed(3)})`;

/** Makes a color darker by a factor below 1. */
export const darker = ([red, green, blue]: Rgb, by: number): Rgb => [red * by, green * by, blue * by];

/** Reads a color that can be read without a browser. Nothing for a name or a variable. */
export const known = (color: string | undefined): Rgb | undefined =>
  color && /^\s*(#|rgb|hsl|hsb)/.test(color) ? rgbOf(color) : undefined;

/** Gives one color as two CSS variables, one for a light and one for a dark page. The stylesheet takes the one of the theme. */
export type ThemedColor = (pick: (paint: Paint) => string) => Record<string, string>;

/** Creates the colors of a picture for both themes. They are the same twice when the card has a color of its own. */
export function createThemedColor(colors: HomePlanColors | undefined): ThemedColor {
  const given = {
    floor: known(colors?.floor),
    walls: known(colors?.walls),
    furniture: known(colors?.furniture),
    light: known(colors?.light),
  };
  const card = known(colors?.card);
  const light = homePaint(card ?? WHITE, given);
  const dark = homePaint(card ?? DARK_CARD, given);
  return (pick) => ({ "--light": pick(light), "--dark": pick(dark) });
}
