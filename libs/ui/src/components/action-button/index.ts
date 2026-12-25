import { ActionButtonRoot } from "./action-button.tsx";
import type { ActionButtonRootProps } from "./action-button.tsx";

export const ActionButton = ActionButtonRoot;
export type ActionButton = { Props: ActionButtonRootProps };

export { ActionButtonRoot };
export type { ActionButtonRootProps, ActionButtonRootProps as ActionButtonProps, ActionButtonStatus } from "./action-button.tsx";
export { actionButtonVariants } from "../../../styles/src/components/action-button/index.ts";
