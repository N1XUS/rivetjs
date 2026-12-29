// Ported from HeroUI v3.2.6 packages/react/src/components/button-group/index.ts (Apache-2.0, © 2025 NextUI Inc.; modified).
import type { ButtonGroupRootProps, ButtonGroupSeparatorSpanProps } from "./button-group.tsx";
import { ButtonGroupRoot, ButtonGroupSeparator } from "./button-group.tsx";

/** Buttons that belong together, joined into one bar. */
export const ButtonGroup = Object.assign(ButtonGroupRoot, {
  Root: ButtonGroupRoot,
  Separator: ButtonGroupSeparator,
});

/** The props of all parts by name, such as `ButtonGroup["SeparatorProps"]`. */
export type ButtonGroup = {
  Props: ButtonGroupRootProps;
  RootProps: ButtonGroupRootProps;
  SeparatorProps: ButtonGroupSeparatorSpanProps;
};

export { ButtonGroupRoot, ButtonGroupSeparator };

export type {
  ButtonGroupRootProps,
  ButtonGroupRootProps as ButtonGroupProps,
  ButtonGroupSeparatorProps,
} from "./button-group.tsx";

export { ButtonGroupContext, BUTTON_GROUP_CHILD } from "./button-group.tsx";

export { buttonGroupVariants } from "../../../styles/src/components/button-group/index.ts";

export type { ButtonGroupVariants } from "../../../styles/src/components/button-group/index.ts";
