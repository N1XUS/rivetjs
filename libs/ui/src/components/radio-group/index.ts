// Ported from HeroUI v3.2.6 packages/react/src/components/radio-group/index.ts (Apache-2.0, © 2025 NextUI Inc.; modified).
import { RadioGroupRoot } from "./radio-group.tsx";
import type { RadioGroupRootProps } from "./radio-group.tsx";

/** A choice of one out of several, with all of them in sight. */
export const RadioGroup = Object.assign(RadioGroupRoot, {
  Root: RadioGroupRoot,
});

/** The props of the group by name, as `RadioGroup["Props"]`. */
export type RadioGroup = {
  Props: RadioGroupRootProps;
  RootProps: RadioGroupRootProps;
};

export { RadioGroupRoot };
export type {
  RadioGroupItem,
  RadioGroupRootProps,
  RadioGroupRootProps as RadioGroupProps,
} from "./radio-group.tsx";

export { radioGroupVariants } from "../../../styles/src/components/radio-group/index.ts";

export type { RadioGroupVariants } from "../../../styles/src/components/radio-group/index.ts";
