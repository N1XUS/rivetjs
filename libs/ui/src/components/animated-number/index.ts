import { AnimatedNumberRoot } from "./animated-number.tsx";
import type { AnimatedNumberRootProps } from "./animated-number.tsx";

/* -------------------------------------------------------------------------------------------------
 * Compound Component
 * -----------------------------------------------------------------------------------------------*/
export const AnimatedNumber = Object.assign(AnimatedNumberRoot, {
  Root: AnimatedNumberRoot,
});

export type AnimatedNumber = {
  Props: AnimatedNumberRootProps;
  RootProps: AnimatedNumberRootProps;
};

/* -------------------------------------------------------------------------------------------------
 * Named Component
 * -----------------------------------------------------------------------------------------------*/
export { AnimatedNumberRoot } from "./animated-number.tsx";
export type { AnimatedNumberRootProps, AnimatedNumberRootProps as AnimatedNumberProps } from "./animated-number.tsx";

/* -------------------------------------------------------------------------------------------------
 * Variants
 * -----------------------------------------------------------------------------------------------*/
export { animatedNumberVariants } from "../../../styles/src/components/animated-number/index.ts";

export type { AnimatedNumberVariants } from "../../../styles/src/components/animated-number/index.ts";
