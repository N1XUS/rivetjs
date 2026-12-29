import { DeviceTileCloseButton, DeviceTileOpenButton, DeviceTileSwitch } from "./buttons.tsx";
import type { DeviceTileCloseButtonProps, DeviceTileSwitchProps } from "./buttons.tsx";
import { DeviceTileExtra, DeviceTileIcon, DeviceTileName, DeviceTileStatus } from "./face.tsx";
import type {
  DeviceTileExtraProps,
  DeviceTileIconProps,
  DeviceTileNameProps,
  DeviceTileStatusProps,
} from "./face.tsx";
import { DeviceTileGroup } from "./group.tsx";
import type { DeviceTileGroupProps } from "./group.tsx";
import { DeviceTileHistory } from "./history.tsx";
import type { DeviceTileHistoryProps } from "./history.tsx";
import { DeviceTileDetail, DeviceTilePanel } from "./panel.tsx";
import type { DeviceTileDetailProps, DeviceTilePanelProps } from "./panel.tsx";
import { DeviceTileRoot } from "./root.tsx";
import type { DeviceTileRootProps } from "./root-props.ts";
import { DeviceTileTimer, DeviceTileTimerOption } from "./timer.tsx";
import type { DeviceTileTimerOptionProps, DeviceTileTimerProps } from "./timer.tsx";

/** A device to switch by one press, that opens into its own details. */
export const DeviceTile = Object.assign(DeviceTileRoot, {
  Root: DeviceTileRoot,
  Group: DeviceTileGroup,
  Icon: DeviceTileIcon,
  Name: DeviceTileName,
  Status: DeviceTileStatus,
  Extra: DeviceTileExtra,
  Switch: DeviceTileSwitch,
  OpenButton: DeviceTileOpenButton,
  CloseButton: DeviceTileCloseButton,
  Panel: DeviceTilePanel,
  Detail: DeviceTileDetail,
  History: DeviceTileHistory,
  Timer: DeviceTileTimer,
  TimerOption: DeviceTileTimerOption,
});

/** The props of all parts by name, such as `DeviceTile["RootProps"]`. */
export type DeviceTile = {
  Props: DeviceTileRootProps;
  RootProps: DeviceTileRootProps;
  GroupProps: DeviceTileGroupProps;
  IconProps: DeviceTileIconProps;
  NameProps: DeviceTileNameProps;
  StatusProps: DeviceTileStatusProps;
  ExtraProps: DeviceTileExtraProps;
  SwitchProps: DeviceTileSwitchProps;
  CloseButtonProps: DeviceTileCloseButtonProps;
  PanelProps: DeviceTilePanelProps;
  DetailProps: DeviceTileDetailProps;
  HistoryProps: DeviceTileHistoryProps;
  TimerProps: DeviceTileTimerProps;
  TimerOptionProps: DeviceTileTimerOptionProps;
};

export { deviceTileVariants } from "../../../styles/src/components/device-tile/index.ts";
export type { DeviceTileVariants } from "../../../styles/src/components/device-tile/index.ts";
export { useDeviceTile } from "./context.ts";
export type { DeviceTileState } from "./context.ts";
export type { DeviceTileLabels } from "./labels.ts";
export type { DeviceTileRootProps as DeviceTileProps } from "./root-props.ts";
export type { DeviceTileTimerOptionState } from "./timer-context.ts";
export {
  DeviceTileCloseButton,
  DeviceTileDetail,
  DeviceTileExtra,
  DeviceTileGroup,
  DeviceTileHistory,
  DeviceTileIcon,
  DeviceTileName,
  DeviceTileOpenButton,
  DeviceTilePanel,
  DeviceTileRoot,
  DeviceTileStatus,
  DeviceTileSwitch,
  DeviceTileTimer,
  DeviceTileTimerOption,
};
export type {
  DeviceTileCloseButtonProps,
  DeviceTileDetailProps,
  DeviceTileExtraProps,
  DeviceTileGroupProps,
  DeviceTileHistoryProps,
  DeviceTileIconProps,
  DeviceTileNameProps,
  DeviceTilePanelProps,
  DeviceTileRootProps,
  DeviceTileStatusProps,
  DeviceTileSwitchProps,
  DeviceTileTimerOptionProps,
  DeviceTileTimerProps,
};
