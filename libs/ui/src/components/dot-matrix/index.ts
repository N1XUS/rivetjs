import { DotMatrixRoot } from "./dot-matrix.tsx";
import type { DotMatrixRootProps } from "./dot-matrix.tsx";

/* -------------------------------------------------------------------------------------------------
 * Compound Component
 * -----------------------------------------------------------------------------------------------*/
export const DotMatrix = Object.assign(DotMatrixRoot, {
  Root: DotMatrixRoot,
});

export type DotMatrix = {
  Props: DotMatrixRootProps;
  RootProps: DotMatrixRootProps;
};

/* -------------------------------------------------------------------------------------------------
 * Named Component
 * -----------------------------------------------------------------------------------------------*/
export { DotMatrixRoot } from "./dot-matrix.tsx";
export type { DotMatrixRootProps, DotMatrixRootProps as DotMatrixProps } from "./dot-matrix.tsx";

/* -------------------------------------------------------------------------------------------------
 * Variants
 * -----------------------------------------------------------------------------------------------*/
export { dotMatrixVariants } from "../../../styles/src/components/dot-matrix/index.ts";

export type { DotMatrixVariants } from "../../../styles/src/components/dot-matrix/index.ts";
