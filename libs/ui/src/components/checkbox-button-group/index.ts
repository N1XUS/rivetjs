import {
  CheckboxButtonGroupIndicator,
  CheckboxButtonGroupItem,
  CheckboxButtonGroupItemContent,
  CheckboxButtonGroupItemIcon,
  CheckboxButtonGroupRoot,
} from "./checkbox-button-group.tsx";
import type {
  CheckboxButtonGroupIndicatorSpanProps,
  CheckboxButtonGroupItemProps,
  CheckboxButtonGroupPartSpanProps,
  CheckboxButtonGroupRootProps,
} from "./checkbox-button-group.tsx";

/** A choice of several out of a few, such as add-ons or topics, drawn as cards. */
export const CheckboxButtonGroup = Object.assign(CheckboxButtonGroupRoot, {
  Root: CheckboxButtonGroupRoot,
  Item: CheckboxButtonGroupItem,
  Indicator: CheckboxButtonGroupIndicator,
  ItemContent: CheckboxButtonGroupItemContent,
  ItemIcon: CheckboxButtonGroupItemIcon,
});

/** The props of all parts by name, such as `CheckboxButtonGroup["ItemProps"]`. */
export type CheckboxButtonGroup = {
  Props: CheckboxButtonGroupRootProps;
  RootProps: CheckboxButtonGroupRootProps;
  ItemProps: CheckboxButtonGroupItemProps;
  IndicatorProps: CheckboxButtonGroupIndicatorSpanProps;
  ItemContentProps: CheckboxButtonGroupPartSpanProps;
  ItemIconProps: CheckboxButtonGroupPartSpanProps;
};

export {
  CheckboxButtonGroupRoot,
  CheckboxButtonGroupItem,
  CheckboxButtonGroupIndicator,
  CheckboxButtonGroupItemContent,
  CheckboxButtonGroupItemIcon,
  CheckboxButtonGroupContext,
  CheckboxButtonGroupItemContext,
} from "./checkbox-button-group.tsx";
export type {
  CheckboxButtonGroupItemData,
  CheckboxButtonGroupRootProps,
  CheckboxButtonGroupRootProps as CheckboxButtonGroupProps,
  CheckboxButtonGroupItemProps,
  CheckboxButtonGroupIndicatorProps,
  CheckboxButtonGroupIndicatorSpanProps,
  CheckboxButtonGroupPartProps,
  CheckboxButtonGroupPartSpanProps,
  CheckboxButtonGroupItemRenderProps,
} from "./checkbox-button-group.tsx";

export { checkboxButtonGroupVariants } from "../../../styles/src/components/checkbox-button-group/index.ts";

export type { CheckboxButtonGroupVariants } from "../../../styles/src/components/checkbox-button-group/index.ts";
