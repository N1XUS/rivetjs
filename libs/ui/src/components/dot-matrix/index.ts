import { DotMatrixRoot } from "./dot-matrix.tsx";
import type { DotMatrixRootProps } from "./dot-matrix.tsx";

/** A mound of small dots at the bottom of a box, behind its content, that rises and widens with a voice. */
export const DotMatrix = Object.assign(DotMatrixRoot, {
  Root: DotMatrixRoot,
});

/** The props of the component by name, such as `DotMatrix["RootProps"]`. */
export type DotMatrix = {
  Props: DotMatrixRootProps;
  RootProps: DotMatrixRootProps;
};

export { DotMatrixRoot } from "./dot-matrix.tsx";
export type { DotMatrixRootProps, DotMatrixRootProps as DotMatrixProps } from "./dot-matrix.tsx";

export { dotMatrixVariants } from "../../../styles/src/components/dot-matrix/index.ts";

export type { DotMatrixVariants } from "../../../styles/src/components/dot-matrix/index.ts";
