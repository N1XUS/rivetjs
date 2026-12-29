import { RatingRoot } from "./root.tsx";
import type { RatingProps } from "./types.ts";

/** Stars that show an average, or that people pick one of. */
export const Rating = Object.assign(RatingRoot, { Root: RatingRoot });

/** The props of the parts by name, such as `Rating["RootProps"]`. */
export type Rating = { Props: RatingProps; RootProps: RatingProps };

export { ratingVariants } from "../../../styles/src/components/rating/index.ts";
export type { RatingVariants } from "../../../styles/src/components/rating/index.ts";
export { RatingRoot } from "./root.tsx";
export type { RatingItemRenderProps, RatingProps, RatingProps as RatingRootProps } from "./types.ts";
