import { MicSelectorLevelMeter } from "./level-meter.tsx";
import type { MicSelectorLevelMeterProps } from "./level-meter.tsx";
import { MicSelectorItem, MicSelectorList } from "./list.tsx";
import type { MicSelectorItemProps, MicSelectorListProps } from "./list.tsx";
import { MicSelectorMuteButton } from "./mute-button.tsx";
import type { MicSelectorMuteButtonProps } from "./mute-button.tsx";
import { MicSelectorFooter, MicSelectorPopover } from "./popover.tsx";
import type { MicSelectorFooterProps, MicSelectorPopoverProps } from "./popover.tsx";
import { MicSelectorRoot } from "./root.tsx";
import type { MicSelectorRootProps } from "./root.tsx";
import { MicSelectorStatus } from "./status.tsx";
import type { MicSelectorStatusProps } from "./status.tsx";
import { MicSelectorAlert, MicSelectorIndicator, MicSelectorTrigger, MicSelectorValue } from "./trigger.tsx";
import type {
  MicSelectorAlertProps,
  MicSelectorIndicatorProps,
  MicSelectorTriggerProps,
  MicSelectorValueProps,
} from "./trigger.tsx";

/** Picks a microphone, mutes it, shows the level, and helps out of every permission problem. */
export const MicSelector = Object.assign(MicSelectorRoot, {
  Root: MicSelectorRoot,
  MuteButton: MicSelectorMuteButton,
  Trigger: MicSelectorTrigger,
  Alert: MicSelectorAlert,
  Value: MicSelectorValue,
  Indicator: MicSelectorIndicator,
  Popover: MicSelectorPopover,
  List: MicSelectorList,
  Item: MicSelectorItem,
  LevelMeter: MicSelectorLevelMeter,
  Footer: MicSelectorFooter,
  Status: MicSelectorStatus,
});

/** The props of the parts by name, such as `MicSelector["ItemProps"]`. */
export type MicSelector = {
  Props: MicSelectorRootProps;
  RootProps: MicSelectorRootProps;
  MuteButtonProps: MicSelectorMuteButtonProps;
  TriggerProps: MicSelectorTriggerProps;
  AlertProps: MicSelectorAlertProps;
  ValueProps: MicSelectorValueProps;
  IndicatorProps: MicSelectorIndicatorProps;
  PopoverProps: MicSelectorPopoverProps;
  ListProps: MicSelectorListProps;
  ItemProps: MicSelectorItemProps;
  LevelMeterProps: MicSelectorLevelMeterProps;
  FooterProps: MicSelectorFooterProps;
  StatusProps: MicSelectorStatusProps;
};

export { micSelectorVariants } from "../../../styles/src/components/mic-selector/index.ts";
export type { MicSelectorVariants } from "../../../styles/src/components/mic-selector/index.ts";
export { useMicSelector } from "./context.ts";
export type { MicSelectorLabels } from "./labels.ts";
export * from "./level-meter.tsx";
export * from "./list.tsx";
export * from "./mute-button.tsx";
export * from "./popover.tsx";
export { MicSelectorRoot } from "./root.tsx";
export type { MicSelectorRootProps, MicSelectorRootProps as MicSelectorProps } from "./root.tsx";
export * from "./status.tsx";
export * from "./trigger.tsx";
export type { MicSelectorControls, MicSelectorSlot, MicSelectorVariant } from "./types.ts";
