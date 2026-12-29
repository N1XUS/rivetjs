import { RoverMapActions, RoverMapDockButton, RoverMapStartButton } from "./buttons.tsx";
import type { RoverMapDockButtonProps, RoverMapStartButtonProps } from "./buttons.tsx";
import { RoverMapLine } from "./line.tsx";
import type { RoverMapPartProps } from "./line.tsx";
import { RoverMapMap } from "./map.tsx";
import type { RoverMapMapProps } from "./map.tsx";
import { RoverMapMarker } from "./marker.tsx";
import type { RoverMapMarkerProps } from "./marker.tsx";
import { RoverMapRobot, RoverMapRobots } from "./robots.tsx";
import type { RoverMapRobotProps, RoverMapRobotsProps } from "./robots.tsx";
import { RoverMapRoom, RoverMapRoomNumber, RoverMapRooms, RoverMapRoomTag } from "./rooms.tsx";
import type {
  RoverMapRoomNumberProps,
  RoverMapRoomProps,
  RoverMapRoomsProps,
  RoverMapRoomTagProps,
} from "./rooms.tsx";
import type { RoverMapRootProps } from "./root-props.ts";
import { RoverMapRoot } from "./root.tsx";

/** Robots that clean a home or mow its garden, on one map, asked room by room. */
export const RoverMap = Object.assign(RoverMapRoot, {
  Root: RoverMapRoot,
  Robots: RoverMapRobots,
  Robot: RoverMapRobot,
  Map: RoverMapMap,
  Rooms: RoverMapRooms,
  Room: RoverMapRoom,
  RoomTag: RoverMapRoomTag,
  RoomNumber: RoverMapRoomNumber,
  Marker: RoverMapMarker,
  Line: RoverMapLine,
  Actions: RoverMapActions,
  StartButton: RoverMapStartButton,
  DockButton: RoverMapDockButton,
});

/** The props of all parts by name, such as `RoverMap["RootProps"]`. */
export type RoverMap = {
  Props: RoverMapRootProps;
  RootProps: RoverMapRootProps;
  RobotsProps: RoverMapRobotsProps;
  RobotProps: RoverMapRobotProps;
  MapProps: RoverMapMapProps;
  RoomsProps: RoverMapRoomsProps;
  RoomProps: RoverMapRoomProps;
  RoomTagProps: RoverMapRoomTagProps;
  RoomNumberProps: RoverMapRoomNumberProps;
  MarkerProps: RoverMapMarkerProps;
  LineProps: RoverMapPartProps;
  ActionsProps: RoverMapPartProps;
  StartButtonProps: RoverMapStartButtonProps;
  DockButtonProps: RoverMapDockButtonProps;
};

export { roverMapVariants } from "../../../styles/src/components/rover-map/index.ts";
export type { RoverMapVariants } from "../../../styles/src/components/rover-map/index.ts";
export type { RoverPoint } from "@rivetjs/cdk/rover-map";
export type { HomeMapColors } from "../home-plan/home-map.tsx";
export type { RoverMapButtonState, RoverMapStartState } from "./buttons.tsx";
export { useRoverMap } from "./context.ts";
export type { RoverMapState } from "./context.ts";
export type { RoverMapLabels } from "./labels.ts";
export type { RoverMapMarkerState } from "./marker.tsx";
export type { RoverMapPart } from "./plan-parts.ts";
export type { RoverMapRobotState } from "./robots.tsx";
export type { RoverMapRoomState } from "./rooms.tsx";
export type { RoverMapRootProps as RoverMapProps, RoverRobot } from "./root-props.ts";
export {
  RoverMapActions,
  RoverMapDockButton,
  RoverMapLine,
  RoverMapMap,
  RoverMapMarker,
  RoverMapRobot,
  RoverMapRobots,
  RoverMapRoom,
  RoverMapRoomNumber,
  RoverMapRooms,
  RoverMapRoomTag,
  RoverMapRoot,
  RoverMapStartButton,
};
export type {
  RoverMapDockButtonProps,
  RoverMapMapProps,
  RoverMapMarkerProps,
  RoverMapPartProps,
  RoverMapRobotProps,
  RoverMapRobotsProps,
  RoverMapRoomNumberProps,
  RoverMapRoomProps,
  RoverMapRoomsProps,
  RoverMapRoomTagProps,
  RoverMapRootProps,
  RoverMapStartButtonProps,
};
