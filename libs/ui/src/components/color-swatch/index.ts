// Ported from HeroUI v3.2.6 packages/react/src/components/color-swatch/index.ts (Apache-2.0, © 2025 NextUI Inc.; modified).
import { ColorSwatchRoot } from "./color-swatch.tsx";
import type { ColorSwatchRootProps } from "./color-swatch.tsx";

/** A small sample that shows one color, round or square. */
export const ColorSwatch = Object.assign(ColorSwatchRoot, {
  Root: ColorSwatchRoot,
});

/** The props by name, such as `ColorSwatch["RootProps"]`. */
export type ColorSwatch = {
  Props: ColorSwatchRootProps;
  RootProps: ColorSwatchRootProps;
};

export { ColorSwatchRoot };

export type { ColorSwatchRootProps, ColorSwatchRootProps as ColorSwatchProps } from "./color-swatch.tsx";

export { colorSwatchVariants } from "../../../styles/src/components/color-swatch/index.ts";

export type { ColorSwatchVariants } from "../../../styles/src/components/color-swatch/index.ts";
