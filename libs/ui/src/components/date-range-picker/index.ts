// Ported from HeroUI v3.2.6 packages/react/src/components/date-range-picker/index.ts (Apache-2.0, © 2025 NextUI Inc.; modified).
import {
  DateRangePickerPopover,
  DateRangePickerRangeSeparator,
  DateRangePickerRoot,
  DateRangePickerTrigger,
  DateRangePickerTriggerIndicator,
} from "./date-range-picker.tsx";
import type {
  DateRangePickerPopoverProps,
  DateRangePickerRangeSeparatorProps,
  DateRangePickerRootProps,
  DateRangePickerTriggerIndicatorProps,
  DateRangePickerTriggerProps,
} from "./date-range-picker.tsx";

/** A first and a last date to type or to pick from a calendar that opens at the field. */
export const DateRangePicker = Object.assign(DateRangePickerRoot, {
  Root: DateRangePickerRoot,
  Trigger: DateRangePickerTrigger,
  TriggerIndicator: DateRangePickerTriggerIndicator,
  RangeSeparator: DateRangePickerRangeSeparator,
  Popover: DateRangePickerPopover,
});

/** The props of all parts by name, such as `DateRangePicker["TriggerProps"]`. */
export type DateRangePicker = {
  Props: DateRangePickerRootProps;
  RootProps: DateRangePickerRootProps;
  TriggerProps: DateRangePickerTriggerProps;
  TriggerIndicatorProps: DateRangePickerTriggerIndicatorProps;
  RangeSeparatorProps: DateRangePickerRangeSeparatorProps;
  PopoverProps: DateRangePickerPopoverProps;
};

export {
  DateRangePickerContext,
  DateRangePickerRoot,
  DateRangePickerTrigger,
  DateRangePickerTriggerIndicator,
  DateRangePickerRangeSeparator,
  DateRangePickerPopover,
} from "./date-range-picker.tsx";

export type {
  DateRangePickerRootProps,
  DateRangePickerRootProps as DateRangePickerProps,
  DateRangePickerTriggerProps,
  DateRangePickerTriggerIndicatorProps,
  DateRangePickerRangeSeparatorProps,
  DateRangePickerPopoverProps,
} from "./date-range-picker.tsx";

export { dateRangePickerVariants } from "../../../styles/src/components/date-range-picker/index.ts";

export type { DateRangePickerVariants } from "../../../styles/src/components/date-range-picker/index.ts";
