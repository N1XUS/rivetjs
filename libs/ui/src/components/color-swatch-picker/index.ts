// Ported from HeroUI v3.2.6 packages/react/src/components/color-swatch-picker/index.ts (Apache-2.0, © 2025 NextUI Inc.; modified).
import {
  ColorSwatchPickerIndicator,
  ColorSwatchPickerItem,
  ColorSwatchPickerRoot,
  ColorSwatchPickerSwatch,
} from "./color-swatch-picker.tsx";
import type {
  ColorSwatchPickerIndicatorSpanProps,
  ColorSwatchPickerItemProps,
  ColorSwatchPickerRootProps,
  ColorSwatchPickerSwatchProps,
} from "./color-swatch-picker.tsx";

/** A list of colours to choose one from. */
export const ColorSwatchPicker = Object.assign(ColorSwatchPickerRoot, {
  Root: ColorSwatchPickerRoot,
  Item: ColorSwatchPickerItem,
  Swatch: ColorSwatchPickerSwatch,
  Indicator: ColorSwatchPickerIndicator,
});

/** The props of all parts by name, such as `ColorSwatchPicker["ItemProps"]`. */
export type ColorSwatchPicker = {
  Props: ColorSwatchPickerRootProps;
  RootProps: ColorSwatchPickerRootProps;
  ItemProps: ColorSwatchPickerItemProps;
  SwatchProps: ColorSwatchPickerSwatchProps;
  IndicatorProps: ColorSwatchPickerIndicatorSpanProps;
};

export { ColorSwatchPickerRoot, ColorSwatchPickerItem, ColorSwatchPickerSwatch, ColorSwatchPickerIndicator };

export type {
  ColorSwatchPickerRootProps,
  ColorSwatchPickerRootProps as ColorSwatchPickerProps,
  ColorSwatchPickerItemProps,
  ColorSwatchPickerSwatchProps,
  ColorSwatchPickerIndicatorProps,
} from "./color-swatch-picker.tsx";

export { colorSwatchPickerVariants } from "../../../styles/src/components/color-swatch-picker/index.ts";

export type { ColorSwatchPickerVariants } from "../../../styles/src/components/color-swatch-picker/index.ts";
