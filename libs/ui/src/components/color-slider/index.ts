// Ported from HeroUI v3.2.6 packages/react/src/components/color-slider/index.ts (Apache-2.0, © 2025 NextUI Inc.; modified).
import { ColorSliderOutput, ColorSliderRoot, ColorSliderThumb, ColorSliderTrack } from "./color-slider.tsx";
import type {
  ColorSliderOutputProps,
  ColorSliderRootProps,
  ColorSliderThumbProps,
  ColorSliderTrackProps,
} from "./color-slider.tsx";

/** A slider that changes one channel of a color, such as its hue or how opaque it is. */
export const ColorSlider = Object.assign(ColorSliderRoot, {
  Root: ColorSliderRoot,
  Output: ColorSliderOutput,
  Track: ColorSliderTrack,
  Thumb: ColorSliderThumb,
});

/** The props of all parts by name, such as `ColorSlider["TrackProps"]`. */
export type ColorSlider = {
  Props: ColorSliderRootProps;
  RootProps: ColorSliderRootProps;
  OutputProps: ColorSliderOutputProps;
  TrackProps: ColorSliderTrackProps;
  ThumbProps: ColorSliderThumbProps;
};

export { ColorSliderRoot, ColorSliderOutput, ColorSliderTrack, ColorSliderThumb };

export type {
  ColorSliderRootProps,
  ColorSliderRootProps as ColorSliderProps,
  ColorSliderOutputProps,
  ColorSliderTrackProps,
  ColorSliderThumbProps,
  HSLChannel,
  HSBChannel,
  RGBChannel,
  HSLHSBSharedChannel,
  AlphaChannel,
  ColorSliderChannelProps,
} from "./color-slider.tsx";

export { colorSliderVariants } from "../../../styles/src/components/color-slider/index.ts";

export type { ColorSliderVariants } from "../../../styles/src/components/color-slider/index.ts";
