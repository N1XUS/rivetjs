import { AuroraRoot } from "./aurora.tsx";
import type { AuroraRootProps } from "./aurora.tsx";

/* -------------------------------------------------------------------------------------------------
 * Compound Component
 * -----------------------------------------------------------------------------------------------*/
export const Aurora = Object.assign(AuroraRoot, {
  Root: AuroraRoot,
});

export type Aurora = {
  Props: AuroraRootProps;
  RootProps: AuroraRootProps;
};

/* -------------------------------------------------------------------------------------------------
 * Named Component
 * -----------------------------------------------------------------------------------------------*/
export { AuroraRoot } from "./aurora.tsx";
export type { AuroraRootProps, AuroraRootProps as AuroraProps } from "./aurora.tsx";

/* -------------------------------------------------------------------------------------------------
 * Variants
 * -----------------------------------------------------------------------------------------------*/
export { auroraVariants } from "../../../styles/src/components/aurora/index.ts";

export type { AuroraVariants } from "../../../styles/src/components/aurora/index.ts";
