// Ported from HeroUI v3.2.6 packages/react/src/components/date-picker/index.ts (Apache-2.0, © 2025 NextUI Inc.; modified).
import {
  DatePickerPopover,
  DatePickerRoot,
  DatePickerTrigger,
  DatePickerTriggerIndicator,
} from "./date-picker.tsx";
import type {
  DatePickerPopoverProps,
  DatePickerRootProps,
  DatePickerTriggerIndicatorProps,
  DatePickerTriggerProps,
} from "./date-picker.tsx";

/** A date to type or to pick from a calendar that opens at the field. */
export const DatePicker = Object.assign(DatePickerRoot, {
  Root: DatePickerRoot,
  Trigger: DatePickerTrigger,
  TriggerIndicator: DatePickerTriggerIndicator,
  Popover: DatePickerPopover,
});

/** The props of all parts by name, such as `DatePicker["TriggerProps"]`. */
export type DatePicker = {
  Props: DatePickerRootProps;
  RootProps: DatePickerRootProps;
  TriggerProps: DatePickerTriggerProps;
  TriggerIndicatorProps: DatePickerTriggerIndicatorProps;
  PopoverProps: DatePickerPopoverProps;
};

export {
  DatePickerContext,
  DatePickerRoot,
  DatePickerTrigger,
  DatePickerTriggerIndicator,
  DatePickerPopover,
} from "./date-picker.tsx";

export type {
  DatePickerRootProps,
  DatePickerRootProps as DatePickerProps,
  DatePickerTriggerProps,
  DatePickerTriggerIndicatorProps,
  DatePickerPopoverProps,
} from "./date-picker.tsx";

export { datePickerVariants } from "../../../styles/src/components/date-picker/index.ts";

export type { DatePickerVariants } from "../../../styles/src/components/date-picker/index.ts";
