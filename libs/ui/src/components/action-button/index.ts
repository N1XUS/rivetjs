import { ActionButtonRoot } from "./action-button.tsx";
import type { ActionButtonRootProps } from "./action-button.tsx";

/** A button that waits for an answer, and shows how it went. */
export const ActionButton = ActionButtonRoot;
/** The props by name, as `ActionButton["Props"]`. */
export type ActionButton = { Props: ActionButtonRootProps };

export { ActionButtonRoot };
export type {
  ActionButtonRootProps,
  ActionButtonRootProps as ActionButtonProps,
  ActionButtonStatus,
} from "./action-button.tsx";
export { actionButtonVariants } from "../../../styles/src/components/action-button/index.ts";
