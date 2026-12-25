import { SpotlightRoot } from "./spotlight.tsx";
import type { SpotlightRootProps } from "./spotlight.tsx";

/* -------------------------------------------------------------------------------------------------
 * Compound Component
 * -----------------------------------------------------------------------------------------------*/
export const Spotlight = Object.assign(SpotlightRoot, {
  Root: SpotlightRoot,
});

export type Spotlight = {
  Props: SpotlightRootProps;
  RootProps: SpotlightRootProps;
};

/* -------------------------------------------------------------------------------------------------
 * Named Component
 * -----------------------------------------------------------------------------------------------*/
export { SpotlightRoot } from "./spotlight.tsx";
export type { SpotlightRootProps, SpotlightRootProps as SpotlightProps } from "./spotlight.tsx";

/* -------------------------------------------------------------------------------------------------
 * Variants
 * -----------------------------------------------------------------------------------------------*/
export { spotlightVariants } from "../../../styles/src/components/spotlight/index.ts";

export type { SpotlightVariants } from "../../../styles/src/components/spotlight/index.ts";
