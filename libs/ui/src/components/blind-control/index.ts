import { BlindControlRoot } from "./root.tsx";
import type { BlindControlRootProps } from "./root-props.ts";
import { BlindControlScene } from "./scene.tsx";
import type { BlindControlSceneProps } from "./scene.tsx";
import { BlindControlRetryButton, BlindControlStatus } from "./status.tsx";
import type { BlindControlRetryButtonProps, BlindControlStatusProps } from "./status.tsx";
import { BlindControlStop, BlindControlStops } from "./stops.tsx";
import type { BlindControlStopProps, BlindControlStopsProps } from "./stops.tsx";
import { BlindControlView } from "./view.tsx";
import type { BlindControlViewProps } from "./view.tsx";

/** A window with a blind: pull its rail, tilt its slats, or press a button below. */
export const BlindControl = Object.assign(BlindControlRoot, {
  Root: BlindControlRoot,
  Scene: BlindControlScene,
  View: BlindControlView,
  Status: BlindControlStatus,
  RetryButton: BlindControlRetryButton,
  Stops: BlindControlStops,
  Stop: BlindControlStop,
});

/** The props of all parts by name, such as `BlindControl["RootProps"]`. */
export type BlindControl = {
  Props: BlindControlRootProps;
  RootProps: BlindControlRootProps;
  SceneProps: BlindControlSceneProps;
  ViewProps: BlindControlViewProps;
  StatusProps: BlindControlStatusProps;
  RetryButtonProps: BlindControlRetryButtonProps;
  StopsProps: BlindControlStopsProps;
  StopProps: BlindControlStopProps;
};

export { blindControlVariants } from "../../../styles/src/components/blind-control/index.ts";
export type { BlindControlVariants } from "../../../styles/src/components/blind-control/index.ts";
export { useBlindControl } from "./context.ts";
export type { BlindControlState, BlindControlStopState, BlindStop } from "./context.ts";
export type { BlindControlLabels } from "./labels.ts";
export type { BlindControlRootProps as BlindControlProps } from "./root-props.ts";
export {
  BlindControlRetryButton,
  BlindControlRoot,
  BlindControlScene,
  BlindControlStatus,
  BlindControlStop,
  BlindControlStops,
  BlindControlView,
};
export type {
  BlindControlRetryButtonProps,
  BlindControlRootProps,
  BlindControlSceneProps,
  BlindControlStatusProps,
  BlindControlStopProps,
  BlindControlStopsProps,
  BlindControlViewProps,
};
