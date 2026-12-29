import { SceneButtonDots, SceneButtonIcon, SceneButtonLabel } from "./parts.tsx";
import { SceneButtonGroup, SceneButtonRoot } from "./root.tsx";
import { SceneButtonRetryButton, SceneButtonStatus } from "./status.tsx";
import type { SceneButtonDotsProps, SceneButtonIconProps, SceneButtonLabelProps } from "./parts.tsx";
import type { SceneButtonGroupProps, SceneButtonRootProps } from "./root.tsx";
import type { SceneButtonRetryButtonProps, SceneButtonStatusProps } from "./status.tsx";

/** One press for several devices, with a dot for each one that has answered. */
export const SceneButton = Object.assign(SceneButtonRoot, {
  Root: SceneButtonRoot,
  Icon: SceneButtonIcon,
  Label: SceneButtonLabel,
  Dots: SceneButtonDots,
  Group: SceneButtonGroup,
  Status: SceneButtonStatus,
  RetryButton: SceneButtonRetryButton,
});

/** The props of all parts by name, such as `SceneButton["StatusProps"]`. */
export type SceneButton = {
  Props: SceneButtonRootProps;
  RootProps: SceneButtonRootProps;
  IconProps: SceneButtonIconProps;
  LabelProps: SceneButtonLabelProps;
  DotsProps: SceneButtonDotsProps;
  GroupProps: SceneButtonGroupProps;
  StatusProps: SceneButtonStatusProps;
  RetryButtonProps: SceneButtonRetryButtonProps;
};

export { SceneButtonDots, SceneButtonIcon, SceneButtonLabel } from "./parts.tsx";
export { SceneButtonGroup, SceneButtonRoot } from "./root.tsx";
export { SceneButtonRetryButton, SceneButtonStatus } from "./status.tsx";
export { useSceneButton } from "./context.ts";
export type { SceneButtonDotsProps, SceneButtonIconProps, SceneButtonLabelProps } from "./parts.tsx";
export type {
  SceneButtonGroupProps,
  SceneButtonRootProps,
  SceneButtonRootProps as SceneButtonProps,
} from "./root.tsx";
export type {
  SceneButtonLabels,
  SceneButtonRetryButtonProps,
  SceneButtonStatusProps,
  SceneButtonStatusState,
} from "./status.tsx";
export type { SceneButtonState } from "./context.ts";

export { sceneButtonVariants } from "../../../styles/src/components/scene-button/index.ts";

export type { SceneButtonVariants } from "../../../styles/src/components/scene-button/index.ts";
