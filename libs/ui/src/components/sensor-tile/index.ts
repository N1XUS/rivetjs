import { SensorTileGroup, SensorTileRoot } from "./sensor-tile.tsx";
import type { SensorTileGroupProps, SensorTileRootProps } from "./sensor-tile.tsx";

/* -------------------------------------------------------------------------------------------------
 * Compound Component
 * -----------------------------------------------------------------------------------------------*/
export const SensorTile = Object.assign(SensorTileRoot, {
  Root: SensorTileRoot,
  Group: SensorTileGroup,
});

export type SensorTile = {
  Props: SensorTileRootProps;
  RootProps: SensorTileRootProps;
  GroupProps: SensorTileGroupProps;
};

/* -------------------------------------------------------------------------------------------------
 * Named Component
 * -----------------------------------------------------------------------------------------------*/
export { SensorTileGroup, SensorTileRoot } from "./sensor-tile.tsx";
export type { SensorAlarm, SensorTileGroupProps, SensorTileLabels, SensorTileRootProps, SensorTileRootProps as SensorTileProps } from "./sensor-tile.tsx";
export type { SensorEvent, SensorHistory, SensorLevel, SensorLimit, SensorPoint } from "@rivetjs/cdk/sensor-tile";

/* -------------------------------------------------------------------------------------------------
 * Variants
 * -----------------------------------------------------------------------------------------------*/
export { sensorTileVariants } from "../../../styles/src/components/sensor-tile/index.ts";

export type { SensorTileVariants } from "../../../styles/src/components/sensor-tile/index.ts";
