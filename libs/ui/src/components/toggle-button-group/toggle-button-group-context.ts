// Ported from HeroUI v3.2.6 packages/react/src/components/toggle-button-group/toggle-button-group.tsx (Apache-2.0, © 2025 NextUI Inc.; modified).
// A module of its own: `ToggleButton` reads it and must not load the cdk group with it.
import { createContext } from "@rivetjs/reactivity";

import type { ToggleButtonVariants } from "../../../styles/src/components/toggle-button/index.ts";

/** What the group shares with its buttons and separators. Empty for a button that stands alone. */
interface ToggleButtonGroupContext {
  /** The size of all buttons in the group. A button with a `size` of its own keeps it. */
  size?: ToggleButtonVariants["size"];
  /** No button of the group can be pressed. */
  isDisabled?: boolean;
  /** The group takes the whole width of its parent, and the buttons share it. */
  fullWidth?: boolean;
  /** The buttons stand apart with gaps between them, not joined into one bar. */
  isDetached?: boolean;
  /** Whether the buttons stand side by side or one under the other. */
  orientation?: "horizontal" | "vertical";
}

/** Connects the group with the buttons and separators inside. */
const ToggleButtonGroupContext = createContext<ToggleButtonGroupContext>({});

// Property name to mark direct children of ToggleButtonGroup
/** The name of a property that marks a direct child of a group. */
const TOGGLE_BUTTON_GROUP_CHILD = "__toggle_button_group_child";

export { ToggleButtonGroupContext, TOGGLE_BUTTON_GROUP_CHILD };
