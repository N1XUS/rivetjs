// Ported from HeroUI v3.2.6 packages/react/src/components/color-area/index.ts (Apache-2.0, © 2025 NextUI Inc.; modified).
// Rivet: `ComponentProps<typeof X>` → the parts' prop types; `@heroui/styles` → vendored `styles/`.
import { ColorAreaLine, ColorAreaRoot, ColorAreaThumb } from "./color-area.tsx";
import type { ColorAreaLineProps, ColorAreaRootProps, ColorAreaThumbProps } from "./color-area.tsx";

/* -------------------------------------------------------------------------------------------------
 * Compound Component
 * -----------------------------------------------------------------------------------------------*/
export const ColorArea = Object.assign(ColorAreaRoot, {
  Root: ColorAreaRoot,
  Line: ColorAreaLine,
  Thumb: ColorAreaThumb,
});

export type ColorArea = {
  Props: ColorAreaRootProps;
  RootProps: ColorAreaRootProps;
  LineProps: ColorAreaLineProps;
  ThumbProps: ColorAreaThumbProps;
};

/* -------------------------------------------------------------------------------------------------
 * Named Component
 * -----------------------------------------------------------------------------------------------*/
export { ColorAreaLine, ColorAreaRoot, ColorAreaThumb };

export type { ColorAreaLineProps, ColorAreaRootProps, ColorAreaRootProps as ColorAreaProps, ColorAreaThumbProps } from "./color-area.tsx";

/* -------------------------------------------------------------------------------------------------
 * Variants
 * -----------------------------------------------------------------------------------------------*/
export { colorAreaVariants } from "../../../styles/src/components/color-area/index.ts";

export type { ColorAreaVariants } from "../../../styles/src/components/color-area/index.ts";
