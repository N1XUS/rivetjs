import { ClimateDialDial, ClimateDialInside } from "./dial.tsx";
import type { ClimateDialDialProps, ClimateDialInsideProps } from "./dial.tsx";
import { ClimateDialLight } from "./light.tsx";
import type { ClimateDialLightProps } from "./light.tsx";
import type { ClimateDialRootProps } from "./root-props.ts";
import { ClimateDialRoot } from "./root.tsx";
import { ClimateDialDecrementButton, ClimateDialIncrementButton, ClimateDialStepper } from "./stepper.tsx";
import type { ClimateDialButtonProps, ClimateDialStepperProps } from "./stepper.tsx";
import {
  ClimateDialHint,
  ClimateDialRetryButton,
  ClimateDialStatus,
  ClimateDialStatusIcon,
  ClimateDialText,
} from "./text.tsx";
import type {
  ClimateDialHintProps,
  ClimateDialRetryButtonProps,
  ClimateDialStatusIconProps,
  ClimateDialStatusProps,
  ClimateDialTextProps,
} from "./text.tsx";

/** A thermostat: a dial that shows the day at rest, with two buttons and its words. */
export const ClimateDial = Object.assign(ClimateDialRoot, {
  Root: ClimateDialRoot,
  Light: ClimateDialLight,
  Dial: ClimateDialDial,
  Inside: ClimateDialInside,
  Stepper: ClimateDialStepper,
  DecrementButton: ClimateDialDecrementButton,
  IncrementButton: ClimateDialIncrementButton,
  Text: ClimateDialText,
  Status: ClimateDialStatus,
  StatusIcon: ClimateDialStatusIcon,
  Hint: ClimateDialHint,
  RetryButton: ClimateDialRetryButton,
});

/** The props of all parts by name, such as `ClimateDial["RootProps"]`. */
export type ClimateDial = {
  Props: ClimateDialRootProps;
  RootProps: ClimateDialRootProps;
  LightProps: ClimateDialLightProps;
  DialProps: ClimateDialDialProps;
  InsideProps: ClimateDialInsideProps;
  StepperProps: ClimateDialStepperProps;
  DecrementButtonProps: ClimateDialButtonProps;
  IncrementButtonProps: ClimateDialButtonProps;
  TextProps: ClimateDialTextProps;
  StatusProps: ClimateDialStatusProps;
  StatusIconProps: ClimateDialStatusIconProps;
  HintProps: ClimateDialHintProps;
  RetryButtonProps: ClimateDialRetryButtonProps;
};

export { climateDialVariants } from "../../../styles/src/components/climate-dial/index.ts";
export type { ClimateDialVariants } from "../../../styles/src/components/climate-dial/index.ts";
export type { DayStep as ClimateDialStep } from "@rivetjs/cdk/day-plan";
export { useClimateDial } from "./context.ts";
export type { ClimateDialIconState, ClimateDialState, ClimateMode as ClimateDialMode } from "./context.ts";
export type { ClimateDialLabels } from "./labels.ts";
export type { ClimateDialRootProps as ClimateDialProps } from "./root-props.ts";
export {
  ClimateDialDecrementButton,
  ClimateDialDial,
  ClimateDialHint,
  ClimateDialIncrementButton,
  ClimateDialInside,
  ClimateDialLight,
  ClimateDialRetryButton,
  ClimateDialRoot,
  ClimateDialStatus,
  ClimateDialStatusIcon,
  ClimateDialStepper,
  ClimateDialText,
};
export type {
  ClimateDialButtonProps,
  ClimateDialDialProps,
  ClimateDialHintProps,
  ClimateDialInsideProps,
  ClimateDialLightProps,
  ClimateDialRetryButtonProps,
  ClimateDialRootProps,
  ClimateDialStatusIconProps,
  ClimateDialStatusProps,
  ClimateDialStepperProps,
  ClimateDialTextProps,
};
