// Ported from HeroUI v3.2.6 packages/react/src/components/toolbar/index.ts (Apache-2.0, © 2025 NextUI Inc.; modified).
import { ToolbarRoot } from "./toolbar.tsx";
import type { ToolbarRootProps } from "./toolbar.tsx";

/** Buttons and other controls in one row or column, with arrow keys between them. */
export const Toolbar = Object.assign(ToolbarRoot, {
  Root: ToolbarRoot,
});

/** The props of the toolbar by name, as `Toolbar["Props"]`. */
export type Toolbar = {
  Props: ToolbarRootProps;
  RootProps: ToolbarRootProps;
};

export { ToolbarRoot } from "./toolbar.tsx";

export type { ToolbarRootProps, ToolbarRootProps as ToolbarProps } from "./toolbar.tsx";

export { toolbarVariants } from "../../../styles/src/components/toolbar/index.ts";

export type { ToolbarVariants } from "../../../styles/src/components/toolbar/index.ts";
