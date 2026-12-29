// Ported from HeroUI v3.2.6 packages/react/src/components/color-area/index.ts (Apache-2.0, © 2025 NextUI Inc.; modified).
import { ColorAreaLine, ColorAreaRoot, ColorAreaThumb } from "./color-area.tsx";
import type { ColorAreaLineProps, ColorAreaRootProps, ColorAreaThumbProps } from "./color-area.tsx";

/** A field of colors that changes two channels of a color at once, by dragging a dot. */
export const ColorArea = Object.assign(ColorAreaRoot, {
  Root: ColorAreaRoot,
  Line: ColorAreaLine,
  Thumb: ColorAreaThumb,
});

/** The props of all parts by name, such as `ColorArea["ThumbProps"]`. */
export type ColorArea = {
  Props: ColorAreaRootProps;
  RootProps: ColorAreaRootProps;
  LineProps: ColorAreaLineProps;
  ThumbProps: ColorAreaThumbProps;
};

export { ColorAreaLine, ColorAreaRoot, ColorAreaThumb };

export type {
  ColorAreaLineProps,
  ColorAreaRootProps,
  ColorAreaRootProps as ColorAreaProps,
  ColorAreaThumbProps,
} from "./color-area.tsx";

export { colorAreaVariants } from "../../../styles/src/components/color-area/index.ts";

export type { ColorAreaVariants } from "../../../styles/src/components/color-area/index.ts";
