import {
  MicSelectorItem,
  MicSelectorLevelMeter,
  MicSelectorList,
  MicSelectorMuteButton,
  MicSelectorPopover,
  MicSelectorRoot,
  MicSelectorStatus,
  MicSelectorTrigger,
} from "./mic-selector.tsx";
import type {
  MicSelectorItemProps,
  MicSelectorLevelMeterProps,
  MicSelectorListProps,
  MicSelectorMuteButtonProps,
  MicSelectorPopoverProps,
  MicSelectorRootProps,
  MicSelectorStatusProps,
  MicSelectorTriggerProps,
} from "./mic-selector.tsx";

/* -------------------------------------------------------------------------------------------------
 * Compound Component
 * -----------------------------------------------------------------------------------------------*/
export const MicSelector = Object.assign(MicSelectorRoot, {
  Root: MicSelectorRoot,
  MuteButton: MicSelectorMuteButton,
  Trigger: MicSelectorTrigger,
  Popover: MicSelectorPopover,
  List: MicSelectorList,
  Item: MicSelectorItem,
  LevelMeter: MicSelectorLevelMeter,
  Status: MicSelectorStatus,
});

export type MicSelector = {
  Props: MicSelectorRootProps;
  RootProps: MicSelectorRootProps;
  MuteButtonProps: MicSelectorMuteButtonProps;
  TriggerProps: MicSelectorTriggerProps;
  PopoverProps: MicSelectorPopoverProps;
  ListProps: MicSelectorListProps;
  ItemProps: MicSelectorItemProps;
  LevelMeterProps: MicSelectorLevelMeterProps;
  StatusProps: MicSelectorStatusProps;
};

/* -------------------------------------------------------------------------------------------------
 * Named Component
 * -----------------------------------------------------------------------------------------------*/
export {
  MicSelectorRoot,
  MicSelectorMuteButton,
  MicSelectorTrigger,
  MicSelectorPopover,
  MicSelectorList,
  MicSelectorItem,
  MicSelectorLevelMeter,
  MicSelectorStatus,
} from "./mic-selector.tsx";
export type {
  MicSelectorRootProps,
  MicSelectorRootProps as MicSelectorProps,
  MicSelectorVariant,
  MicSelectorLabels,
  MicSelectorMuteButtonProps,
  MicSelectorTriggerProps,
  MicSelectorPopoverProps,
  MicSelectorListProps,
  MicSelectorItemProps,
  MicSelectorLevelMeterProps,
  MicSelectorStatusProps,
} from "./mic-selector.tsx";

/* -------------------------------------------------------------------------------------------------
 * Variants
 * -----------------------------------------------------------------------------------------------*/
export { micSelectorVariants } from "../../../styles/src/components/mic-selector/index.ts";

export type { MicSelectorVariants } from "../../../styles/src/components/mic-selector/index.ts";
