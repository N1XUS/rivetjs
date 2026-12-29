// Ported from HeroUI v3.2.6 packages/react/src/components/close-button/index.ts (Apache-2.0, © 2025 NextUI Inc.; modified).
import { CloseButtonRoot } from "./close-button.tsx";
import type { CloseButtonRootProps } from "./close-button.tsx";

/** The small button with a cross that closes what it stands in. */
export const CloseButton = Object.assign(CloseButtonRoot, {
  Root: CloseButtonRoot,
});

/** The props of the button by name, as `CloseButton["Props"]`. */
export type CloseButton = {
  Props: CloseButtonRootProps;
  RootProps: CloseButtonRootProps;
};

export { CloseButtonRoot };

export type { CloseButtonRootProps, CloseButtonRootProps as CloseButtonProps } from "./close-button.tsx";

export { closeButtonVariants } from "../../../styles/src/components/close-button/index.ts";

export type { CloseButtonVariants } from "../../../styles/src/components/close-button/index.ts";
