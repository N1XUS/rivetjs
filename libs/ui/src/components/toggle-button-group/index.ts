// Ported from HeroUI v3.2.6 packages/react/src/components/toggle-button-group/index.ts (Apache-2.0, © 2025 NextUI Inc.; modified).
import type {
  ToggleButtonGroupRootProps,
  ToggleButtonGroupSeparatorSpanProps,
} from "./toggle-button-group.tsx";
import { ToggleButtonGroupRoot, ToggleButtonGroupSeparator } from "./toggle-button-group.tsx";

/** Buttons in a row that stay pressed, such as bold and italic, or left, centre and right. */
export const ToggleButtonGroup = Object.assign(ToggleButtonGroupRoot, {
  Root: ToggleButtonGroupRoot,
  Separator: ToggleButtonGroupSeparator,
});

/** The props of all parts by name, such as `ToggleButtonGroup["SeparatorProps"]`. */
export type ToggleButtonGroup = {
  Props: ToggleButtonGroupRootProps;
  RootProps: ToggleButtonGroupRootProps;
  SeparatorProps: ToggleButtonGroupSeparatorSpanProps;
};

export { ToggleButtonGroupRoot, ToggleButtonGroupSeparator };

export type {
  ToggleButtonGroupRootProps,
  ToggleButtonGroupRootProps as ToggleButtonGroupProps,
  ToggleButtonGroupSeparatorProps,
} from "./toggle-button-group.tsx";

export { ToggleButtonGroupContext, TOGGLE_BUTTON_GROUP_CHILD } from "./toggle-button-group.tsx";

export { toggleButtonGroupVariants } from "../../../styles/src/components/toggle-button-group/index.ts";

export type { ToggleButtonGroupVariants } from "../../../styles/src/components/toggle-button-group/index.ts";
