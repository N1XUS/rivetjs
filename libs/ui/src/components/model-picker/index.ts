import {
  ModelPickerEffort,
  ModelPickerItem,
  ModelPickerList,
  ModelPickerOption,
  ModelPickerPopover,
} from "./panel.tsx";
import type {
  ModelPickerItemProps,
  ModelPickerListProps,
  ModelPickerOptionProps,
  ModelPickerPopoverProps,
} from "./panel.tsx";
import { ModelPickerRoot } from "./root.tsx";
import type { ModelPickerRootProps } from "./root.tsx";
import {
  ModelPickerFlag,
  ModelPickerIndicator,
  ModelPickerLevel,
  ModelPickerName,
  ModelPickerTrigger,
} from "./trigger.tsx";
import type { ModelPickerFlagProps, ModelPickerTextProps, ModelPickerTriggerProps } from "./trigger.tsx";

/** Which model answers, how hard it thinks, and what else belongs to that choice. */
export const ModelPicker = Object.assign(ModelPickerRoot, {
  Root: ModelPickerRoot,
  Trigger: ModelPickerTrigger,
  Name: ModelPickerName,
  Level: ModelPickerLevel,
  Flag: ModelPickerFlag,
  Indicator: ModelPickerIndicator,
  Popover: ModelPickerPopover,
  List: ModelPickerList,
  Item: ModelPickerItem,
  Effort: ModelPickerEffort,
  Option: ModelPickerOption,
});

/** The props of the parts by name, such as `ModelPicker["RootProps"]`. */
export type ModelPicker = {
  Props: ModelPickerRootProps;
  RootProps: ModelPickerRootProps;
  TriggerProps: ModelPickerTriggerProps;
  TextProps: ModelPickerTextProps;
  FlagProps: ModelPickerFlagProps;
  PopoverProps: ModelPickerPopoverProps;
  ListProps: ModelPickerListProps;
  ItemProps: ModelPickerItemProps;
  OptionProps: ModelPickerOptionProps;
};

export { modelPickerVariants } from "../../../styles/src/components/model-picker/index.ts";
export type { ModelPickerVariants } from "../../../styles/src/components/model-picker/index.ts";
export { useModelPicker } from "./context.ts";
export type { ModelPickerState, PickerModel } from "./context.ts";
export type { ModelPickerLabels } from "./labels.ts";
export * from "./panel.tsx";
export * from "./root.tsx";
export type { ModelPickerRootProps as ModelPickerProps } from "./root.tsx";
export * from "./trigger.tsx";
export type { ModelPickerEffortProps } from "./panel.tsx";
