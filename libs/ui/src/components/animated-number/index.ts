import { AnimatedNumberRoot } from "./animated-number.tsx";
import type { AnimatedNumberRootProps } from "./animated-number.tsx";

/** A formatted number whose digits roll to the next value. */
export const AnimatedNumber = Object.assign(AnimatedNumberRoot, {
  Root: AnimatedNumberRoot,
});

/** The props by name, such as `AnimatedNumber["RootProps"]`. */
export type AnimatedNumber = {
  Props: AnimatedNumberRootProps;
  RootProps: AnimatedNumberRootProps;
};

export { AnimatedNumberRoot } from "./animated-number.tsx";
export type {
  AnimatedNumberRootProps,
  AnimatedNumberRootProps as AnimatedNumberProps,
} from "./animated-number.tsx";

export { animatedNumberVariants } from "../../../styles/src/components/animated-number/index.ts";

export type { AnimatedNumberVariants } from "../../../styles/src/components/animated-number/index.ts";
