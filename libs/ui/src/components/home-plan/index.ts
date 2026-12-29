import { HomePlanBackButton, HomePlanControls, HomePlanTurnButton, HomePlanViewSwitch } from "./controls.tsx";
import type {
  HomePlanBackButtonProps,
  HomePlanControlsProps,
  HomePlanTurnButtonProps,
  HomePlanViewSwitchProps,
} from "./controls.tsx";
import { HomePlanDevice, HomePlanDevices } from "./devices.tsx";
import type { HomePlanDeviceProps, HomePlanDevicesProps } from "./devices.tsx";
import {
  HomePlanFloorButton,
  HomePlanFloorPicker,
  HomePlanFloorRail,
  HomePlanWholeButton,
} from "./floor-rail.tsx";
import type {
  HomePlanFloorButtonProps,
  HomePlanFloorPickerProps,
  HomePlanFloorRailProps,
  HomePlanWholeButtonProps,
} from "./floor-rail.tsx";
import { HomePlanFloor, HomePlanFloors, HomePlanFloorTag } from "./floors.tsx";
import type { HomePlanFloorProps, HomePlanFloorsProps, HomePlanFloorTagProps } from "./floors.tsx";
import { HomePlanLayers } from "./layers.tsx";
import { HomePlanMarker, HomePlanOverlay } from "./marker.tsx";
import type { HomePlanMarkerProps, HomePlanOverlayProps } from "./marker.tsx";
import { HomePlanRoom, HomePlanRooms, HomePlanRoomTag } from "./rooms.tsx";
import type { HomePlanRoomProps, HomePlanRoomsProps, HomePlanRoomTagProps } from "./rooms.tsx";
import type { HomePlanRootProps } from "./root-props.ts";
import { HomePlanRoot } from "./root.tsx";
import { HomePlanStairs, HomePlanStairsButton } from "./stairs.tsx";
import type { HomePlanStairsButtonProps, HomePlanStairsProps } from "./stairs.tsx";
import { HomePlanTitle } from "./title.tsx";
import type { HomePlanTitleProps } from "./title.tsx";
import { HomePlanZoomControls } from "./zoom-controls.tsx";
import type { HomePlanZoomControlsProps } from "./zoom-controls.tsx";

/** A home from above or standing up, with the light its lamps really give. */
export const HomePlan = Object.assign(HomePlanRoot, {
  Root: HomePlanRoot,
  Rooms: HomePlanRooms,
  Room: HomePlanRoom,
  RoomTag: HomePlanRoomTag,
  Devices: HomePlanDevices,
  Device: HomePlanDevice,
  Marker: HomePlanMarker,
  Overlay: HomePlanOverlay,
  BackButton: HomePlanBackButton,
  Controls: HomePlanControls,
  TurnButton: HomePlanTurnButton,
  ViewSwitch: HomePlanViewSwitch,
  Title: HomePlanTitle,
  FloorRail: HomePlanFloorRail,
  FloorPicker: HomePlanFloorPicker,
  FloorButton: HomePlanFloorButton,
  WholeButton: HomePlanWholeButton,
  Floors: HomePlanFloors,
  Floor: HomePlanFloor,
  FloorTag: HomePlanFloorTag,
  Stairs: HomePlanStairs,
  StairsButton: HomePlanStairsButton,
  Layers: HomePlanLayers,
  ZoomControls: HomePlanZoomControls,
});

/** The props of all parts by name, such as `HomePlan["RootProps"]`. */
export type HomePlan = {
  Props: HomePlanRootProps;
  RootProps: HomePlanRootProps;
  RoomsProps: HomePlanRoomsProps;
  RoomProps: HomePlanRoomProps;
  RoomTagProps: HomePlanRoomTagProps;
  DevicesProps: HomePlanDevicesProps;
  DeviceProps: HomePlanDeviceProps;
  MarkerProps: HomePlanMarkerProps;
  OverlayProps: HomePlanOverlayProps;
  BackButtonProps: HomePlanBackButtonProps;
  ControlsProps: HomePlanControlsProps;
  TurnButtonProps: HomePlanTurnButtonProps;
  ViewSwitchProps: HomePlanViewSwitchProps;
  TitleProps: HomePlanTitleProps;
  FloorRailProps: HomePlanFloorRailProps;
  FloorPickerProps: HomePlanFloorPickerProps;
  FloorButtonProps: HomePlanFloorButtonProps;
  WholeButtonProps: HomePlanWholeButtonProps;
  FloorsProps: HomePlanFloorsProps;
  FloorProps: HomePlanFloorProps;
  FloorTagProps: HomePlanFloorTagProps;
  StairsProps: HomePlanStairsProps;
  StairsButtonProps: HomePlanStairsButtonProps;
  ZoomControlsProps: HomePlanZoomControlsProps;
};

export { homePlanVariants } from "../../../styles/src/components/home-plan/index.ts";
export type { HomePlanVariants } from "../../../styles/src/components/home-plan/index.ts";
export { useHomePlan } from "./context.ts";
export type { HomePlanState, HomePlanView } from "./context.ts";
export * from "./controls.tsx";
export * from "./devices.tsx";
export * from "./floor-rail.tsx";
export type { HomePlanFloorState } from "./floor-state.ts";
export * from "./floors.tsx";
export type { HomePlanLabels } from "./labels.ts";
export type { HomePlanLayer, HomePlanPin } from "./layer-types.ts";
export * from "./layers.tsx";
export * from "./marker.tsx";
export * from "./rooms.tsx";
export type { HomePlanRootProps, HomePlanRootProps as HomePlanProps } from "./root-props.ts";
export * from "./root.tsx";
export * from "./stairs.tsx";
export * from "./title.tsx";
export * from "./zoom-controls.tsx";
