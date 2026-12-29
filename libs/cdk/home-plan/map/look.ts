import type { Rgb } from "../../light-tone/tone.ts";
import { homePaint, isDark } from "../colors.ts";
import { gardenPaint } from "../garden/colors.ts";
import { createPageColors } from "../page-colors.ts";
import type { HomeMapLook } from "./types.ts";

/** The colors of a map, all in numbers. */
export type MapColors = Pick<HomeMapLook, "isDark" | "home" | "garden" | "accent" | "lost">;

/** The colors of a map that nobody has colored, on a light and on a dark card. */
interface MapDefaults {
  /** The floor of every room. */
  floor: Rgb;
  /** The sides of the walls. */
  walls: Rgb;
  /** All furniture in the rooms. */
  furniture: Rgb;
  /** The accent of what moves in the map. */
  accent: Rgb;
}

const LIGHT: MapDefaults = {
  floor: [255, 255, 255],
  walls: [211, 211, 217],
  furniture: [226, 226, 231],
  accent: [26, 123, 242],
};
const DARK: MapDefaults = {
  floor: [52, 52, 58],
  walls: [74, 74, 84],
  furniture: [83, 83, 93],
  accent: [74, 151, 255],
};

/** Creates the reader of the colors that the page gives a map. */
export function createMapColors(root: HTMLElement, canvas: HTMLElement): () => MapColors {
  const { card: readCard, read } = createPageColors(root, canvas);
  return () => {
    const card = readCard();
    const isOnDark = isDark(card);
    const defaults = isOnDark ? DARK : LIGHT;
    const home = homePaint(card, {
      floor: read("floor") ?? defaults.floor,
      walls: read("walls") ?? defaults.walls,
      furniture: read("furniture") ?? defaults.furniture,
    });
    const garden = gardenPaint(isOnDark, {
      grass: read("grass"),
      leaf: read("leaf"),
      soil: read("soil"),
      water: read("water"),
    });
    return {
      isDark: isOnDark,
      home,
      garden,
      accent: read("accent") ?? defaults.accent,
      lost: read("lost") ?? home.lost,
    };
  };
}
