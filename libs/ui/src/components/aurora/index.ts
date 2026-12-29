import { AuroraRoot } from "./aurora.tsx";
import type { AuroraRootProps } from "./aurora.tsx";

/** Light that rises from the bottom edge of a box, behind its content, for one that listens or answers. */
export const Aurora = Object.assign(AuroraRoot, {
  Root: AuroraRoot,
});

/** The props of the component by name, such as `Aurora["RootProps"]`. */
export type Aurora = {
  Props: AuroraRootProps;
  RootProps: AuroraRootProps;
};

export { AuroraRoot } from "./aurora.tsx";
export type { AuroraRootProps, AuroraRootProps as AuroraProps } from "./aurora.tsx";

export { auroraVariants } from "../../../styles/src/components/aurora/index.ts";

export type { AuroraVariants } from "../../../styles/src/components/aurora/index.ts";
