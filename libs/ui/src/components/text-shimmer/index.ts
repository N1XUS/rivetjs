import { TextShimmerRoot } from "./text-shimmer.tsx";
import type { TextShimmerProps } from "./text-shimmer.tsx";

/** A band of light that sweeps over a short label while something is going on. */
export const TextShimmer = Object.assign(TextShimmerRoot, { Root: TextShimmerRoot });

/** The props of the component by name, such as `TextShimmer["RootProps"]`. */
export type TextShimmer = {
  Props: TextShimmerProps;
  RootProps: TextShimmerProps;
};

export { TextShimmerRoot } from "./text-shimmer.tsx";
export type { TextShimmerProps, TextShimmerProps as TextShimmerRootProps } from "./text-shimmer.tsx";

export { textShimmerVariants } from "../../../styles/src/components/text-shimmer/index.ts";

export type { TextShimmerVariants } from "../../../styles/src/components/text-shimmer/index.ts";
