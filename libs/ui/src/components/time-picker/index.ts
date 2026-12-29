import {
  TimePickerPopover,
  TimePickerRoot,
  TimePickerTrigger,
  TimePickerTriggerIndicator,
  TimePickerWheels,
} from "./time-picker.tsx";
import type {
  TimePickerPopoverProps,
  TimePickerRootProps,
  TimePickerTriggerIndicatorProps,
  TimePickerTriggerProps,
  TimePickerWheelsProps,
} from "./time-picker.tsx";

/** A time to type or to turn on wheels that open at the field. */
export const TimePicker = Object.assign(TimePickerRoot, {
  Root: TimePickerRoot,
  Trigger: TimePickerTrigger,
  TriggerIndicator: TimePickerTriggerIndicator,
  Popover: TimePickerPopover,
  Wheels: TimePickerWheels,
});

/** The props of all parts by name, such as `TimePicker["WheelsProps"]`. */
export type TimePicker = {
  Props: TimePickerRootProps;
  RootProps: TimePickerRootProps;
  TriggerProps: TimePickerTriggerProps;
  TriggerIndicatorProps: TimePickerTriggerIndicatorProps;
  PopoverProps: TimePickerPopoverProps;
  WheelsProps: TimePickerWheelsProps;
};

export {
  TimePickerContext,
  TimePickerRoot,
  TimePickerTrigger,
  TimePickerTriggerIndicator,
  TimePickerPopover,
  TimePickerWheels,
} from "./time-picker.tsx";

export type {
  TimePickerRootProps,
  TimePickerRootProps as TimePickerProps,
  TimePickerTriggerProps,
  TimePickerTriggerIndicatorProps,
  TimePickerPopoverProps,
  TimePickerWheelsProps,
} from "./time-picker.tsx";

export { timePickerVariants } from "../../../styles/src/components/time-picker/index.ts";

export type { TimePickerVariants } from "../../../styles/src/components/time-picker/index.ts";
