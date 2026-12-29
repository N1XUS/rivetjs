// Ported from HeroUI v3.2.6 packages/react/src/components/skeleton/index.ts (Apache-2.0, © 2025 NextUI Inc.; modified).
import type { SkeletonRootDivProps } from "./skeleton.tsx";
import { SkeletonRoot } from "./skeleton.tsx";

/** A grey block that holds the place of something that is still loading. */
export const Skeleton = Object.assign(SkeletonRoot, {
  Root: SkeletonRoot,
});

/** The props of all parts by name, such as `Skeleton["RootProps"]`. */
export type Skeleton = {
  Props: SkeletonRootDivProps;
  RootProps: SkeletonRootDivProps;
};

export { SkeletonRoot };

export type { SkeletonRootProps, SkeletonRootProps as SkeletonProps } from "./skeleton.tsx";

export { skeletonVariants } from "../../../styles/src/components/skeleton/index.ts";

export type { SkeletonVariants } from "../../../styles/src/components/skeleton/index.ts";
