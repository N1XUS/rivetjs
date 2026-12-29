import { SensorTileAction } from "./action.tsx";
import type { SensorTileActionProps } from "./action.tsx";
import { SensorTileGroup } from "./group.tsx";
import type { SensorTileGroupProps } from "./group.tsx";
import { SensorTileHours } from "./hours.tsx";
import type { SensorTileHoursProps } from "./hours.tsx";
import { SensorTilePlot } from "./plot.tsx";
import type { SensorTilePlotProps } from "./plot.tsx";
import type { SensorTileRootProps } from "./root-props.ts";
import { SensorTileRoot } from "./root.tsx";
import { SensorTileExtra, SensorTileName, SensorTileNote, SensorTileValue } from "./text.tsx";
import type {
  SensorTileExtraProps,
  SensorTileNameProps,
  SensorTileNoteProps,
  SensorTileValueProps,
} from "./text.tsx";
import { SensorTileWater } from "./water.tsx";
import type { SensorTileWaterProps } from "./water.tsx";

/** A sensor and its last day on a small tile, read with a finger, with an alarm that brings it forward. */
export const SensorTile = Object.assign(SensorTileRoot, {
  Root: SensorTileRoot,
  Group: SensorTileGroup,
  Name: SensorTileName,
  Value: SensorTileValue,
  Note: SensorTileNote,
  Extra: SensorTileExtra,
  Plot: SensorTilePlot,
  Hours: SensorTileHours,
  Water: SensorTileWater,
  Action: SensorTileAction,
});

/** The props of all parts by name, such as `SensorTile["RootProps"]`. */
export type SensorTile = {
  Props: SensorTileRootProps;
  RootProps: SensorTileRootProps;
  GroupProps: SensorTileGroupProps;
  NameProps: SensorTileNameProps;
  ValueProps: SensorTileValueProps;
  NoteProps: SensorTileNoteProps;
  ExtraProps: SensorTileExtraProps;
  PlotProps: SensorTilePlotProps;
  HoursProps: SensorTileHoursProps;
  WaterProps: SensorTileWaterProps;
  ActionProps: SensorTileActionProps;
};

export { sensorTileVariants } from "../../../styles/src/components/sensor-tile/index.ts";
export type { SensorTileVariants } from "../../../styles/src/components/sensor-tile/index.ts";
export type {
  SensorEvent,
  SensorHistory,
  SensorLevel,
  SensorLimit,
  SensorPoint,
} from "@rivetjs/cdk/sensor-tile";
export type { SensorTileActionState } from "./action.tsx";
export { useSensorTile } from "./context.ts";
export type { SensorTileState } from "./context.ts";
export type { SensorTileLabels } from "./labels.ts";
export type { SensorAlarm, SensorTileRootProps as SensorTileProps } from "./root-props.ts";
export {
  SensorTileAction,
  SensorTileExtra,
  SensorTileGroup,
  SensorTileHours,
  SensorTileName,
  SensorTileNote,
  SensorTilePlot,
  SensorTileRoot,
  SensorTileValue,
  SensorTileWater,
};
export type {
  SensorTileActionProps,
  SensorTileExtraProps,
  SensorTileGroupProps,
  SensorTileHoursProps,
  SensorTileNameProps,
  SensorTileNoteProps,
  SensorTilePlotProps,
  SensorTileRootProps,
  SensorTileValueProps,
  SensorTileWaterProps,
};
