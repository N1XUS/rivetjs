// Ported from HeroUI v3.2.6 packages/react/src/components/button/index.ts (Apache-2.0, © 2025 NextUI Inc.; modified).
import { BUTTON_GROUP_CHILD } from "../button-group/button-group-context.ts";
import { ButtonRoot } from "./button.tsx";
import type { ButtonRootProps } from "./button.tsx";

/** A button in the look of the library, for something that happens on this page. */
export const Button = Object.assign(ButtonRoot, {
  Root: ButtonRoot,
});

/** The props of the button by name, as `Button["Props"]`. */
export type Button = {
  Props: ButtonRootProps;
  RootProps: ButtonRootProps;
};

export { ButtonRoot };

export type { ButtonRootProps, ButtonRootProps as ButtonProps } from "./button.tsx";

export { BUTTON_GROUP_CHILD };

export { buttonVariants } from "../../../styles/src/components/button/index.ts";

export type { ButtonVariants } from "../../../styles/src/components/button/index.ts";
