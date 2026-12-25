import { DeviceTileGroup, DeviceTileHistory, DeviceTileRoot, DeviceTileTimer } from "./device-tile.tsx";
import type { DeviceTileGroupProps, DeviceTileHistoryProps, DeviceTileRootProps, DeviceTileTimerProps } from "./device-tile.tsx";

/* -------------------------------------------------------------------------------------------------
 * Compound Component
 * -----------------------------------------------------------------------------------------------*/
export const DeviceTile = Object.assign(DeviceTileRoot, {
  Root: DeviceTileRoot,
  Group: DeviceTileGroup,
  History: DeviceTileHistory,
  Timer: DeviceTileTimer,
});

export type DeviceTile = {
  Props: DeviceTileRootProps;
  RootProps: DeviceTileRootProps;
  GroupProps: DeviceTileGroupProps;
  HistoryProps: DeviceTileHistoryProps;
  TimerProps: DeviceTileTimerProps;
};

/* -------------------------------------------------------------------------------------------------
 * Named Component
 * -----------------------------------------------------------------------------------------------*/
export { DeviceTileGroup, DeviceTileHistory, DeviceTileRoot, DeviceTileTimer } from "./device-tile.tsx";
export type {
  DeviceTileGroupProps,
  DeviceTileHistoryProps,
  DeviceTileLabels,
  DeviceTileRootProps,
  DeviceTileRootProps as DeviceTileProps,
  DeviceTileTimerProps,
} from "./device-tile.tsx";

/* -------------------------------------------------------------------------------------------------
 * Variants
 * -----------------------------------------------------------------------------------------------*/
export { deviceTileVariants } from "../../../styles/src/components/device-tile/index.ts";

export type { DeviceTileVariants } from "../../../styles/src/components/device-tile/index.ts";
