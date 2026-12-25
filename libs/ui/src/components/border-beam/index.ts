import { BorderBeamRoot } from "./border-beam.tsx";
import type { BorderBeamRootProps } from "./border-beam.tsx";

/* -------------------------------------------------------------------------------------------------
 * Compound Component
 * -----------------------------------------------------------------------------------------------*/
export const BorderBeam = Object.assign(BorderBeamRoot, {
  Root: BorderBeamRoot,
});

export type BorderBeam = {
  Props: BorderBeamRootProps;
  RootProps: BorderBeamRootProps;
};

/* -------------------------------------------------------------------------------------------------
 * Named Component
 * -----------------------------------------------------------------------------------------------*/
export { BorderBeamRoot } from "./border-beam.tsx";
export type { BorderBeamRootProps, BorderBeamRootProps as BorderBeamProps } from "./border-beam.tsx";

/* -------------------------------------------------------------------------------------------------
 * Variants
 * -----------------------------------------------------------------------------------------------*/
export { borderBeamVariants } from "../../../styles/src/components/border-beam/index.ts";

export type { BorderBeamVariants } from "../../../styles/src/components/border-beam/index.ts";
