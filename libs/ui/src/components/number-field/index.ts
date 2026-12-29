// Ported from HeroUI v3.2.6 packages/react/src/components/number-field/index.ts (Apache-2.0, © 2025 NextUI Inc.; modified).
import {
  NumberFieldDecrementButton,
  NumberFieldGroup,
  NumberFieldIncrementButton,
  NumberFieldInput,
  NumberFieldRoot,
} from "./number-field.tsx";
import type {
  NumberFieldDecrementButtonProps,
  NumberFieldGroupProps,
  NumberFieldIncrementButtonProps,
  NumberFieldInputProps,
  NumberFieldRootProps,
} from "./number-field.tsx";

/** A field for a number, with a button for more and one for less. */
export const NumberField = Object.assign(NumberFieldRoot, {
  Root: NumberFieldRoot,
  Group: NumberFieldGroup,
  Input: NumberFieldInput,
  IncrementButton: NumberFieldIncrementButton,
  DecrementButton: NumberFieldDecrementButton,
});

/** The props of all parts by name, such as `NumberField["GroupProps"]`. */
export type NumberField = {
  Props: NumberFieldRootProps;
  RootProps: NumberFieldRootProps;
  GroupProps: NumberFieldGroupProps;
  InputProps: NumberFieldInputProps;
  IncrementButtonProps: NumberFieldIncrementButtonProps;
  DecrementButtonProps: NumberFieldDecrementButtonProps;
};

export {
  NumberFieldDecrementButton,
  NumberFieldGroup,
  NumberFieldIncrementButton,
  NumberFieldInput,
  NumberFieldRoot,
};

export type {
  NumberFieldRootProps,
  NumberFieldRootProps as NumberFieldProps,
  NumberFieldGroupProps,
  NumberFieldInputProps,
  NumberFieldIncrementButtonProps,
  NumberFieldDecrementButtonProps,
} from "./number-field.tsx";

export { numberFieldVariants } from "../../../styles/src/components/number-field/index.ts";

export type { NumberFieldVariants } from "../../../styles/src/components/number-field/index.ts";
