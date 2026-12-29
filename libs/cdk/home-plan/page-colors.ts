import { isDarkSurface, readColor } from "../effects/palette.ts";
import type { Rgb } from "../light-tone/index.tsx";

/** The color of a card nobody has given a color, on a light and on a dark page. */
const CARD: Record<"light" | "dark", Rgb> = { light: [255, 255, 255], dark: [25, 25, 28] };

/** Reads the colors that the page gives a home. */
export interface PageColors {
  /** The color of `--home-plan-<name>` in any form CSS knows, as the page shows it. Nothing when there is none. */
  read(name: string): Rgb | undefined;
  /** The color the home lies on: that of the app, else the one that goes with the text around the home. */
  card(): Rgb;
}

/** Creates the reader for one home. The browser turns any color into numbers, for which it is set on the canvas for a moment. */
export function createPageColors(root: HTMLElement, canvas: HTMLElement): PageColors {
  const view = root.ownerDocument.defaultView!;
  const colors: PageColors = {
    read(name) {
      const variable = `--home-plan-${name}`;
      if (!view.getComputedStyle(root).getPropertyValue(variable).trim()) return undefined;
      canvas.style.color = `var(${variable})`;
      const color = readColor(view.getComputedStyle(canvas).color);
      canvas.style.color = "";
      return color;
    },
    card() {
      const text = readColor(view.getComputedStyle(root.parentElement ?? root).color);
      return colors.read("card") ?? CARD[isDarkSurface(text) ? "dark" : "light"];
    },
  };
  return colors;
}
