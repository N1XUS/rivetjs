// Ported from HeroUI v3.2.6 packages/react/src/components/button-group/button-group.tsx (Apache-2.0, © 2025 NextUI Inc.; modified).
// A module of its own: `Button` reads it and must not load the cdk group with it.
import { createContext } from "@rivetjs/reactivity";

import type { ButtonVariants } from "../../../styles/src/components/button/index.ts";

/** What the group shares with its buttons and separators. Empty for a button that stands alone. */
interface ButtonGroupContext {
  /** The size of all buttons in the group. A button with a `size` of its own keeps it. */
  size?: ButtonVariants["size"];
  /** The look of all buttons in the group. A button with a `variant` of its own keeps it. */
  variant?: ButtonVariants["variant"];
  /** No button of the group can be pressed. */
  isDisabled?: boolean;
  /** The group takes the whole width of its parent, and the buttons share it. */
  fullWidth?: ButtonVariants["fullWidth"];
  /** Whether the buttons stand side by side or one under the other. */
  orientation?: "horizontal" | "vertical";
}

/** Connects the group with the buttons and separators inside. */
const ButtonGroupContext = createContext<ButtonGroupContext>({});

// Property name to mark direct children of ButtonGroup
/** The name of a property that keeps a `Button` out of the group around it when it is `false`. */
const BUTTON_GROUP_CHILD = "__button_group_child";

export { ButtonGroupContext, BUTTON_GROUP_CHILD };
