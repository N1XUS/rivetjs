// Ported from HeroUI v3.2.6 packages/react/src/components/label/index.ts (Apache-2.0, © 2025 NextUI Inc.; modified).
import { LabelRoot } from "./label.tsx";
import type { LabelRootProps } from "./label.tsx";

/** The words that name a field. */
export const Label = Object.assign(LabelRoot, {
  Root: LabelRoot,
});

/** The props of the label by name, as `Label["Props"]`. */
export type Label = {
  Props: LabelRootProps;
  RootProps: LabelRootProps;
};

export { LabelRoot };

export type { LabelRootProps, LabelRootProps as LabelProps } from "./label.tsx";

export { labelVariants } from "../../../styles/src/components/label/index.ts";

export type { LabelVariants } from "../../../styles/src/components/label/index.ts";
