import { SpotlightRoot } from "./spotlight.tsx";
import type { SpotlightRootProps } from "./spotlight.tsx";

/** A trail of colour behind the pointer, under the content of a box. */
export const Spotlight = Object.assign(SpotlightRoot, {
  Root: SpotlightRoot,
});

/** The props of the component by name, such as `Spotlight["RootProps"]`. */
export type Spotlight = {
  Props: SpotlightRootProps;
  RootProps: SpotlightRootProps;
};

export { SpotlightRoot } from "./spotlight.tsx";
export type { SpotlightRootProps, SpotlightRootProps as SpotlightProps } from "./spotlight.tsx";

export { spotlightVariants } from "../../../styles/src/components/spotlight/index.ts";

export type { SpotlightVariants } from "../../../styles/src/components/spotlight/index.ts";
