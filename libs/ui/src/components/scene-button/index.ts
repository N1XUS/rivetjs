import { SceneButtonGroup, SceneButtonRoot, SceneButtonStatus } from "./scene-button.tsx";

/* -------------------------------------------------------------------------------------------------
 * Compound Component
 * -----------------------------------------------------------------------------------------------*/
export const SceneButton = Object.assign(SceneButtonRoot, {
  Root: SceneButtonRoot,
  Group: SceneButtonGroup,
  Status: SceneButtonStatus,
});

/* -------------------------------------------------------------------------------------------------
 * Named Component
 * -----------------------------------------------------------------------------------------------*/
export { SceneButtonGroup, SceneButtonRoot, SceneButtonStatus } from "./scene-button.tsx";

export type { SceneButtonGroupProps, SceneButtonLabels, SceneButtonRootProps, SceneButtonStatusProps } from "./scene-button.tsx";
export type { SceneButtonRootProps as SceneButtonProps } from "./scene-button.tsx";

/* -------------------------------------------------------------------------------------------------
 * Variants
 * -----------------------------------------------------------------------------------------------*/
export { sceneButtonVariants } from "../../../styles/src/components/scene-button/index.ts";

export type { SceneButtonVariants } from "../../../styles/src/components/scene-button/index.ts";
