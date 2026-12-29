import {
  DeliveryPickerDay,
  DeliveryPickerDayNumber,
  DeliveryPickerDayPrice,
  DeliveryPickerDayWeekday,
} from "./day.tsx";
import type {
  DeliveryPickerDayProps,
  DeliveryPickerDayNumberProps,
  DeliveryPickerDayPriceProps,
  DeliveryPickerDayWeekdayProps,
} from "./day.tsx";
import { DeliveryPickerDays } from "./days.tsx";
import type { DeliveryPickerDaysProps } from "./days.tsx";
import { DeliveryPickerGoal, DeliveryPickerGoalBar, DeliveryPickerGoalText } from "./goal.tsx";
import type {
  DeliveryPickerGoalProps,
  DeliveryPickerGoalBarProps,
  DeliveryPickerGoalTextProps,
} from "./goal.tsx";
import {
  DeliveryPickerOption,
  DeliveryPickerOptionDetail,
  DeliveryPickerOptionName,
  DeliveryPickerOptions,
} from "./options.tsx";
import type {
  DeliveryPickerOptionProps,
  DeliveryPickerOptionDetailProps,
  DeliveryPickerOptionNameProps,
  DeliveryPickerOptionsProps,
} from "./options.tsx";
import { DeliveryPickerRoot } from "./root.tsx";
import type { DeliveryPickerRootProps } from "./root.tsx";
import { DeliveryPickerChosen, DeliveryPickerCost, DeliveryPickerSummary } from "./summary.tsx";
import type {
  DeliveryPickerChosenProps,
  DeliveryPickerCostProps,
  DeliveryPickerSummaryProps,
} from "./summary.tsx";
import { DeliveryPickerWays } from "./ways.tsx";
import type { DeliveryPickerWaysProps } from "./ways.tsx";

/** A day, and a time or a place, on columns as high as the day is dear. */
export const DeliveryPicker = Object.assign(DeliveryPickerRoot, {
  Root: DeliveryPickerRoot,
  Goal: DeliveryPickerGoal,
  GoalText: DeliveryPickerGoalText,
  GoalBar: DeliveryPickerGoalBar,
  Ways: DeliveryPickerWays,
  Days: DeliveryPickerDays,
  Day: DeliveryPickerDay,
  DayPrice: DeliveryPickerDayPrice,
  DayWeekday: DeliveryPickerDayWeekday,
  DayNumber: DeliveryPickerDayNumber,
  Options: DeliveryPickerOptions,
  Option: DeliveryPickerOption,
  OptionName: DeliveryPickerOptionName,
  OptionDetail: DeliveryPickerOptionDetail,
  Summary: DeliveryPickerSummary,
  Chosen: DeliveryPickerChosen,
  Cost: DeliveryPickerCost,
});

/** The props of all parts by name, such as `DeliveryPicker["RootProps"]`. */
export type DeliveryPicker = {
  Props: DeliveryPickerRootProps;
  RootProps: DeliveryPickerRootProps;
  GoalProps: DeliveryPickerGoalProps;
  GoalTextProps: DeliveryPickerGoalTextProps;
  GoalBarProps: DeliveryPickerGoalBarProps;
  WaysProps: DeliveryPickerWaysProps;
  DaysProps: DeliveryPickerDaysProps;
  DayProps: DeliveryPickerDayProps;
  DayPriceProps: DeliveryPickerDayPriceProps;
  DayWeekdayProps: DeliveryPickerDayWeekdayProps;
  DayNumberProps: DeliveryPickerDayNumberProps;
  OptionsProps: DeliveryPickerOptionsProps;
  OptionProps: DeliveryPickerOptionProps;
  OptionNameProps: DeliveryPickerOptionNameProps;
  OptionDetailProps: DeliveryPickerOptionDetailProps;
  SummaryProps: DeliveryPickerSummaryProps;
  ChosenProps: DeliveryPickerChosenProps;
  CostProps: DeliveryPickerCostProps;
};

export { deliveryPrice, resolveDelivery } from "@rivetjs/cdk/delivery-picker";
export type {
  DeliveryDay,
  DeliveryDayPart,
  DeliveryDayView,
  DeliveryOption,
  DeliveryOptionView,
  DeliveryValue,
  DeliveryWay,
} from "@rivetjs/cdk/delivery-picker";
export { deliveryPickerVariants } from "../../../styles/src/components/delivery-picker/index.ts";
export type { DeliveryPickerVariants } from "../../../styles/src/components/delivery-picker/index.ts";
export { useDeliveryPicker } from "./context.ts";
export type { DeliveryPickerState } from "./context.ts";
export * from "./day.tsx";
export * from "./days.tsx";
export * from "./goal.tsx";
export type { DeliveryPickerLabels } from "./labels.ts";
export * from "./options.tsx";
export * from "./root.tsx";
export type { DeliveryPickerRootProps as DeliveryPickerProps } from "./root.tsx";
export * from "./summary.tsx";
export * from "./ways.tsx";
