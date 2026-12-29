// Ported from HeroUI v3.2.6 packages/react/src/components/color-field/index.ts (Apache-2.0, © 2025 NextUI Inc.; modified).
import {
  ColorInputGroupInput,
  ColorInputGroupPrefix,
  ColorInputGroupRoot,
  ColorInputGroupSuffix,
} from "../color-input-group/index.ts";
import type {
  ColorInputGroupInputProps,
  ColorInputGroupPrefixProps,
  ColorInputGroupRootProps,
  ColorInputGroupSuffixProps,
} from "../color-input-group/index.ts";

import { ColorFieldRoot } from "./color-field.tsx";
import type { ColorFieldRootProps } from "./color-field.tsx";

/** A field in which a color is typed, as a hex value or as the number of one channel. */
export const ColorField = Object.assign(ColorFieldRoot, {
  Root: ColorFieldRoot,
  Group: ColorInputGroupRoot,
  Input: ColorInputGroupInput,
  Prefix: ColorInputGroupPrefix,
  Suffix: ColorInputGroupSuffix,
});

/** The props of all parts by name, such as `ColorField["InputProps"]`. */
export type ColorField = {
  Props: ColorFieldRootProps;
  RootProps: ColorFieldRootProps;
  GroupProps: ColorInputGroupRootProps;
  InputProps: ColorInputGroupInputProps;
  PrefixProps: ColorInputGroupPrefixProps;
  SuffixProps: ColorInputGroupSuffixProps;
};

export { ColorFieldRoot };

export type {
  ColorFieldRootProps,
  ColorFieldRootProps as ColorFieldProps,
  ColorValue,
} from "./color-field.tsx";

export { colorFieldVariants } from "../../../styles/src/components/color-field/index.ts";

export type { ColorFieldVariants } from "../../../styles/src/components/color-field/index.ts";
