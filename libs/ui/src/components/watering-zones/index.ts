import { WateringZonesActions, WateringZonesSettingsButton, WateringZonesStartButton } from "./actions.tsx";
import type {
  WateringZonesActionsProps,
  WateringZonesSettingsButtonProps,
  WateringZonesStartButtonProps,
} from "./actions.tsx";
import { WateringZonesPump, WateringZonesPumpName } from "./pump.tsx";
import type { WateringZonesPumpProps, WateringZonesPumpNameProps } from "./pump.tsx";
import { WateringZonesRoot } from "./root.tsx";
import type { WateringZonesRootProps } from "./root-props.ts";
import { WateringZonesSentence } from "./sentence.tsx";
import type { WateringZonesSentenceProps } from "./sentence.tsx";
import { WateringZonesSetting, WateringZonesSettings } from "./settings.tsx";
import type { WateringZonesSettingProps, WateringZonesSettingsProps } from "./settings.tsx";
import { WateringZonesMap, WateringZonesMapZone, WateringZonesStage } from "./stage.tsx";
import type { WateringZonesMapProps, WateringZonesMapZoneProps, WateringZonesStageProps } from "./stage.tsx";
import { WateringZonesAxis, WateringZonesTimeline, WateringZonesZones } from "./timeline.tsx";
import type {
  WateringZonesAxisProps,
  WateringZonesTimelineProps,
  WateringZonesZonesProps,
} from "./timeline.tsx";
import { WateringZonesZone } from "./zone.tsx";
import type { WateringZonesZoneProps } from "./zone.tsx";
import { WateringZonesZoneLane, WateringZonesZoneName, WateringZonesZoneValue } from "./zone-parts.tsx";
import type {
  WateringZonesZoneLaneProps,
  WateringZonesZoneNameProps,
  WateringZonesZoneValueProps,
} from "./zone-parts.tsx";

/** What the garden gets tonight: zones on one axis of time, the pump and its rests, the garden as a map. */
export const WateringZones = Object.assign(WateringZonesRoot, {
  Root: WateringZonesRoot,
  Stage: WateringZonesStage,
  Map: WateringZonesMap,
  MapZone: WateringZonesMapZone,
  Settings: WateringZonesSettings,
  Setting: WateringZonesSetting,
  Sentence: WateringZonesSentence,
  Timeline: WateringZonesTimeline,
  Zones: WateringZonesZones,
  Zone: WateringZonesZone,
  ZoneName: WateringZonesZoneName,
  ZoneLane: WateringZonesZoneLane,
  ZoneValue: WateringZonesZoneValue,
  Pump: WateringZonesPump,
  PumpName: WateringZonesPumpName,
  Axis: WateringZonesAxis,
  Actions: WateringZonesActions,
  StartButton: WateringZonesStartButton,
  SettingsButton: WateringZonesSettingsButton,
});

/** The props of all parts by name, such as `WateringZones["RootProps"]`. */
export type WateringZones = {
  Props: WateringZonesRootProps;
  RootProps: WateringZonesRootProps;
  StageProps: WateringZonesStageProps;
  MapProps: WateringZonesMapProps;
  MapZoneProps: WateringZonesMapZoneProps;
  SettingsProps: WateringZonesSettingsProps;
  SettingProps: WateringZonesSettingProps;
  SentenceProps: WateringZonesSentenceProps;
  TimelineProps: WateringZonesTimelineProps;
  ZonesProps: WateringZonesZonesProps;
  ZoneProps: WateringZonesZoneProps;
  ZoneNameProps: WateringZonesZoneNameProps;
  ZoneLaneProps: WateringZonesZoneLaneProps;
  ZoneValueProps: WateringZonesZoneValueProps;
  PumpProps: WateringZonesPumpProps;
  PumpNameProps: WateringZonesPumpNameProps;
  AxisProps: WateringZonesAxisProps;
  ActionsProps: WateringZonesActionsProps;
  StartButtonProps: WateringZonesStartButtonProps;
  SettingsButtonProps: WateringZonesSettingsButtonProps;
};

export type {
  WateringPlan,
  WateringProgress,
  WateringPump,
  WateringSettings,
  WateringStep,
  WateringZone,
} from "@rivetjs/cdk/watering";
export { wateringZonesVariants } from "../../../styles/src/components/watering-zones/index.ts";
export type { WateringZonesVariants } from "../../../styles/src/components/watering-zones/index.ts";
export type { HomeMapColors } from "../home-plan/home-map.tsx";
export type { WateringZonesSettingsButtonState, WateringZonesStartButtonState } from "./actions.tsx";
export { useWateringZone, useWateringZones } from "./context.ts";
export type { WateringZonesState, WateringZonesZoneState } from "./context.ts";
export type { WateringZonesLabels } from "./labels.ts";
export type { WateringZonesRootProps as WateringZonesProps } from "./root-props.ts";
export type { WateringZonesSettingsState } from "./settings.tsx";
export type { WateringZonesMapZoneState } from "./stage.tsx";
export {
  WateringZonesActions,
  WateringZonesAxis,
  WateringZonesMap,
  WateringZonesMapZone,
  WateringZonesPump,
  WateringZonesPumpName,
  WateringZonesRoot,
  WateringZonesSentence,
  WateringZonesSetting,
  WateringZonesSettings,
  WateringZonesSettingsButton,
  WateringZonesStage,
  WateringZonesStartButton,
  WateringZonesTimeline,
  WateringZonesZone,
  WateringZonesZoneLane,
  WateringZonesZoneName,
  WateringZonesZoneValue,
  WateringZonesZones,
};
export type {
  WateringZonesActionsProps,
  WateringZonesAxisProps,
  WateringZonesMapProps,
  WateringZonesMapZoneProps,
  WateringZonesPumpNameProps,
  WateringZonesPumpProps,
  WateringZonesRootProps,
  WateringZonesSentenceProps,
  WateringZonesSettingProps,
  WateringZonesSettingsButtonProps,
  WateringZonesSettingsProps,
  WateringZonesStageProps,
  WateringZonesStartButtonProps,
  WateringZonesTimelineProps,
  WateringZonesZoneLaneProps,
  WateringZonesZoneNameProps,
  WateringZonesZoneProps,
  WateringZonesZoneValueProps,
  WateringZonesZonesProps,
};
