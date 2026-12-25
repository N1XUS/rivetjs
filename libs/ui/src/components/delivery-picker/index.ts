import {
  DeliveryPickerDays,
  DeliveryPickerGoal,
  DeliveryPickerOptions,
  DeliveryPickerRoot,
  DeliveryPickerSummary,
  DeliveryPickerWays,
} from "./delivery-picker.tsx";
import type {
  DeliveryPickerDaysProps,
  DeliveryPickerGoalProps,
  DeliveryPickerOptionsProps,
  DeliveryPickerRootProps,
  DeliveryPickerSummaryProps,
  DeliveryPickerWaysProps,
} from "./delivery-picker.tsx";

/* -------------------------------------------------------------------------------------------------
 * Compound Component
 * -----------------------------------------------------------------------------------------------*/
export const DeliveryPicker = Object.assign(DeliveryPickerRoot, {
  Root: DeliveryPickerRoot,
  Goal: DeliveryPickerGoal,
  Ways: DeliveryPickerWays,
  Days: DeliveryPickerDays,
  Options: DeliveryPickerOptions,
  Summary: DeliveryPickerSummary,
});

export type DeliveryPicker = {
  Props: DeliveryPickerRootProps;
  RootProps: DeliveryPickerRootProps;
  GoalProps: DeliveryPickerGoalProps;
  WaysProps: DeliveryPickerWaysProps;
  DaysProps: DeliveryPickerDaysProps;
  OptionsProps: DeliveryPickerOptionsProps;
  SummaryProps: DeliveryPickerSummaryProps;
};

/* -------------------------------------------------------------------------------------------------
 * Named Component
 * -----------------------------------------------------------------------------------------------*/
export {
  DeliveryPickerDays,
  DeliveryPickerGoal,
  DeliveryPickerOptions,
  DeliveryPickerRoot,
  DeliveryPickerSummary,
  DeliveryPickerWays,
} from "./delivery-picker.tsx";
export type {
  DeliveryDay,
  DeliveryOption,
  DeliveryPickerDaysProps,
  DeliveryPickerGoalProps,
  DeliveryPickerLabels,
  DeliveryPickerOptionsProps,
  DeliveryPickerRootProps,
  DeliveryPickerRootProps as DeliveryPickerProps,
  DeliveryPickerSummaryProps,
  DeliveryPickerWaysProps,
  DeliveryValue,
  DeliveryWay,
} from "./delivery-picker.tsx";
/** For the bill of the app: what a choice costs, and the first one that can be had. */
export { deliveryPrice, resolveDelivery } from "@rivetjs/cdk/delivery-picker";

/* -------------------------------------------------------------------------------------------------
 * Variants
 * -----------------------------------------------------------------------------------------------*/
export { deliveryPickerVariants } from "../../../styles/src/components/delivery-picker/index.ts";

export type { DeliveryPickerVariants } from "../../../styles/src/components/delivery-picker/index.ts";
