// Ported from HeroUI v3.2.6 packages/react/src/components/color-input-group/index.ts (Apache-2.0, © 2025 NextUI Inc.; modified).
import {
  ColorInputGroupInput,
  ColorInputGroupPrefix,
  ColorInputGroupRoot,
  ColorInputGroupSuffix,
} from "./color-input-group.tsx";
import type {
  ColorInputGroupInputProps,
  ColorInputGroupPrefixProps,
  ColorInputGroupRootProps,
  ColorInputGroupSuffixProps,
} from "./color-input-group.tsx";

/** The frame of a color field: the input with a place before and after it. */
export const ColorInputGroup = Object.assign(ColorInputGroupRoot, {
  Root: ColorInputGroupRoot,
  Input: ColorInputGroupInput,
  Prefix: ColorInputGroupPrefix,
  Suffix: ColorInputGroupSuffix,
});

/** The props of all parts by name, such as `ColorInputGroup["InputProps"]`. */
export type ColorInputGroup = {
  Props: ColorInputGroupRootProps;
  RootProps: ColorInputGroupRootProps;
  InputProps: ColorInputGroupInputProps;
  PrefixProps: ColorInputGroupPrefixProps;
  SuffixProps: ColorInputGroupSuffixProps;
};

export { ColorInputGroupRoot, ColorInputGroupInput, ColorInputGroupPrefix, ColorInputGroupSuffix };

export type {
  ColorInputGroupRootProps,
  ColorInputGroupRootProps as ColorInputGroupProps,
  ColorInputGroupInputProps,
  ColorInputGroupPrefixProps,
  ColorInputGroupSuffixProps,
} from "./color-input-group.tsx";

export { colorInputGroupVariants } from "../../../styles/src/components/color-input-group/index.ts";

export type { ColorInputGroupVariants } from "../../../styles/src/components/color-input-group/index.ts";
