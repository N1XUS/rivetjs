import {
  RadioButtonGroupIndicator,
  RadioButtonGroupItem,
  RadioButtonGroupItemContent,
  RadioButtonGroupItemIcon,
  RadioButtonGroupRoot,
} from "./radio-button-group.tsx";
import type {
  RadioButtonGroupIndicatorSpanProps,
  RadioButtonGroupItemProps,
  RadioButtonGroupPartSpanProps,
  RadioButtonGroupRootProps,
} from "./radio-button-group.tsx";

/** A choice of one out of a few, such as a plan or a way to pay, drawn as cards. */
export const RadioButtonGroup = Object.assign(RadioButtonGroupRoot, {
  Root: RadioButtonGroupRoot,
  Item: RadioButtonGroupItem,
  Indicator: RadioButtonGroupIndicator,
  ItemContent: RadioButtonGroupItemContent,
  ItemIcon: RadioButtonGroupItemIcon,
});

/** The props of all parts by name, such as `RadioButtonGroup["ItemProps"]`. */
export type RadioButtonGroup = {
  Props: RadioButtonGroupRootProps;
  RootProps: RadioButtonGroupRootProps;
  ItemProps: RadioButtonGroupItemProps;
  IndicatorProps: RadioButtonGroupIndicatorSpanProps;
  ItemContentProps: RadioButtonGroupPartSpanProps;
  ItemIconProps: RadioButtonGroupPartSpanProps;
};

export {
  RadioButtonGroupRoot,
  RadioButtonGroupItem,
  RadioButtonGroupIndicator,
  RadioButtonGroupItemContent,
  RadioButtonGroupItemIcon,
  RadioButtonGroupContext,
  RadioButtonGroupItemContext,
} from "./radio-button-group.tsx";
export type {
  RadioButtonGroupItemData,
  RadioButtonGroupRootProps,
  RadioButtonGroupRootProps as RadioButtonGroupProps,
  RadioButtonGroupItemProps,
  RadioButtonGroupIndicatorProps,
  RadioButtonGroupIndicatorSpanProps,
  RadioButtonGroupPartProps,
  RadioButtonGroupPartSpanProps,
  RadioButtonGroupItemRenderProps,
} from "./radio-button-group.tsx";

export { radioButtonGroupVariants } from "../../../styles/src/components/radio-button-group/index.ts";

export type { RadioButtonGroupVariants } from "../../../styles/src/components/radio-button-group/index.ts";
