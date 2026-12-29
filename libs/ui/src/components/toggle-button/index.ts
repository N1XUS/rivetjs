// Ported from HeroUI v3.2.6 packages/react/src/components/toggle-button/index.ts (Apache-2.0, © 2025 NextUI Inc.; modified).
import { ToggleButtonRoot } from "./toggle-button.tsx";
import type { ToggleButtonRootProps } from "./toggle-button.tsx";

/** A button that stays pressed, such as bold in a toolbar, a star or a filter. */
export const ToggleButton = Object.assign(ToggleButtonRoot, {
  Root: ToggleButtonRoot,
});

/** The props of the button by name, as `ToggleButton["Props"]`. */
export type ToggleButton = {
  Props: ToggleButtonRootProps;
  RootProps: ToggleButtonRootProps;
};

export { ToggleButtonRoot };

export type { ToggleButtonRootProps, ToggleButtonRootProps as ToggleButtonProps } from "./toggle-button.tsx";

export { toggleButtonVariants } from "../../../styles/src/components/toggle-button/index.ts";

export type { ToggleButtonVariants } from "../../../styles/src/components/toggle-button/index.ts";
