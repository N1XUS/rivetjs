import {
  StepperContent,
  StepperDescription,
  StepperIcon,
  StepperIndicator,
  StepperRoot,
  StepperSeparator,
  StepperStep,
  StepperTitle,
  useStepperStep,
} from "./stepper.tsx";
import type {
  StepperIndicatorProps,
  StepperRootProps,
  StepperSeparatorProps,
  StepperStepProps,
  StepperTextProps,
} from "./stepper.tsx";

/** A list of steps that shows how far one has come. */
export const Stepper = Object.assign(StepperRoot, {
  Root: StepperRoot,
  Step: StepperStep,
  Indicator: StepperIndicator,
  Icon: StepperIcon,
  Content: StepperContent,
  Title: StepperTitle,
  Description: StepperDescription,
  Separator: StepperSeparator,
});

/** The props of all parts by name, such as `Stepper["StepProps"]`. */
export type Stepper = {
  Props: StepperRootProps;
  RootProps: StepperRootProps;
  StepProps: StepperStepProps;
  IndicatorProps: StepperIndicatorProps;
  IconProps: StepperTextProps;
  ContentProps: StepperTextProps;
  TitleProps: StepperTextProps;
  DescriptionProps: StepperTextProps;
  SeparatorProps: StepperSeparatorProps;
};

export {
  StepperRoot,
  StepperStep,
  StepperIndicator,
  StepperIcon,
  StepperContent,
  StepperTitle,
  StepperDescription,
  StepperSeparator,
  useStepperStep,
};

export type {
  StepperRootProps,
  StepperRootProps as StepperProps,
  StepperStepProps,
  StepperIndicatorProps,
  StepperTextProps,
  StepperSeparatorProps,
  StepperStepStatus,
  StepperStepState,
} from "./stepper.tsx";

export { stepperVariants } from "../../../styles/src/components/stepper/index.ts";

export type { StepperVariants } from "../../../styles/src/components/stepper/index.ts";
