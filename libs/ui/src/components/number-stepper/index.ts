import { NumberStepperDecrementButton, NumberStepperIncrementButton } from "./buttons.tsx";
import type { NumberStepperButtonProps } from "./buttons.tsx";
import { NumberStepperGroup } from "./group.tsx";
import type { NumberStepperGroupProps } from "./group.tsx";
import { NumberStepperRoot } from "./number-stepper.tsx";
import type { NumberStepperRootProps } from "./number-stepper.tsx";
import { NumberStepperValue } from "./value.tsx";
import type { NumberStepperValueProps } from "./value.tsx";

/** A small number between a minus and a plus button, such as guests or goods in a cart. */
export const NumberStepper = Object.assign(NumberStepperRoot, {
  Root: NumberStepperRoot,
  Group: NumberStepperGroup,
  Value: NumberStepperValue,
  DecrementButton: NumberStepperDecrementButton,
  IncrementButton: NumberStepperIncrementButton,
});

/** The props of all parts by name, such as `NumberStepper["ValueProps"]`. */
export type NumberStepper = {
  Props: NumberStepperRootProps;
  RootProps: NumberStepperRootProps;
  GroupProps: NumberStepperGroupProps;
  ValueProps: NumberStepperValueProps;
  DecrementButtonProps: NumberStepperButtonProps;
  IncrementButtonProps: NumberStepperButtonProps;
};

export {
  NumberStepperRoot,
  NumberStepperGroup,
  NumberStepperValue,
  NumberStepperDecrementButton,
  NumberStepperIncrementButton,
};
export { NumberStepperContext } from "./context.ts";

export type {
  NumberStepperRootProps,
  NumberStepperRootProps as NumberStepperProps,
  NumberStepperRenderProps,
} from "./number-stepper.tsx";
export type { NumberStepperGroupProps } from "./group.tsx";
export type { NumberStepperValueProps, NumberStepperValueRenderProps } from "./value.tsx";
export type { NumberStepperButtonProps } from "./buttons.tsx";

export { numberStepperVariants } from "../../../styles/src/components/number-stepper/index.ts";

export type { NumberStepperVariants } from "../../../styles/src/components/number-stepper/index.ts";
