/** Colors as the browser counts them. A canvas knows neither variables nor `light-dark()`. */
export interface LayerColors {
  /** Turns any color of CSS into one a canvas understands. */
  read(css: string): string;
  /** Forgets all answers, because the theme may have changed. */
  forget(): void;
}

/** Creates the reader of colors. It sets them on `probe` for a moment to ask the browser. */
export function layerColors(probe: HTMLElement): LayerColors {
  const known = new Map<string, string>();
  const colors: LayerColors = {
    read(css) {
      // A name or a number is the same everywhere; everything else is asked of the page once.
      if (!/var\(|light-dark|currentcolor|color-mix/i.test(css)) return css;
      let color = known.get(css);
      if (!color) {
        probe.style.color = css;
        color = probe.ownerDocument.defaultView!.getComputedStyle(probe).color;
        probe.style.color = "";
        known.set(css, color);
      }
      return color;
    },
    forget: () => known.clear(),
  };
  return colors;
}
