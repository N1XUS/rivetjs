import {
  CellSelectIndicator,
  CellSelectItem,
  CellSelectLabel,
  CellSelectPopover,
  CellSelectRoot,
  CellSelectTrigger,
  CellSelectValue,
} from "./cell-select.tsx";
import type {
  CellSelectIndicatorProps,
  CellSelectItemProps,
  CellSelectLabelProps,
  CellSelectPopoverProps,
  CellSelectRootProps,
  CellSelectTriggerProps,
  CellSelectValueProps,
} from "./cell-select.tsx";

/** A cell of a settings list that shows what is chosen and opens a list to choose from. */
export const CellSelect = Object.assign(CellSelectRoot, {
  Root: CellSelectRoot,
  Trigger: CellSelectTrigger,
  Label: CellSelectLabel,
  Value: CellSelectValue,
  Indicator: CellSelectIndicator,
  Popover: CellSelectPopover,
  Item: CellSelectItem,
});

/** The props of all parts by name, such as `CellSelect["TriggerProps"]`. */
export type CellSelect<M extends "single" | "multiple" = "single", T extends object = object> = {
  Props: CellSelectRootProps<M, T>;
  RootProps: CellSelectRootProps<M, T>;
  TriggerProps: CellSelectTriggerProps;
  LabelProps: CellSelectLabelProps;
  ValueProps: CellSelectValueProps;
  IndicatorProps: CellSelectIndicatorProps;
  PopoverProps: CellSelectPopoverProps;
  ItemProps: CellSelectItemProps<T>;
};

export {
  CellSelectRoot,
  CellSelectTrigger,
  CellSelectLabel,
  CellSelectValue,
  CellSelectIndicator,
  CellSelectPopover,
  CellSelectItem,
  CellSelectContext,
} from "./cell-select.tsx";
export type {
  CellSelectRootProps,
  CellSelectRootProps as CellSelectProps,
  CellSelectTriggerProps,
  CellSelectLabelProps,
  CellSelectValueProps,
  CellSelectIndicatorProps,
  CellSelectPopoverProps,
  CellSelectItemProps,
  CellSelectValueRenderProps,
} from "./cell-select.tsx";

export { cellSelectVariants } from "../../../styles/src/components/cell-select/index.ts";

export type { CellSelectVariants } from "../../../styles/src/components/cell-select/index.ts";
