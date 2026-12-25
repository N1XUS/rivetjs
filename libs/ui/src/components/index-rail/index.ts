import { IndexRailRoot } from "./index-rail.tsx";
import type { IndexRailRootProps, IndexRailSection } from "./index-rail.tsx";

/* -------------------------------------------------------------------------------------------------
 * Compound Component
 * -----------------------------------------------------------------------------------------------*/
export const IndexRail = Object.assign(IndexRailRoot, {
  Root: IndexRailRoot,
});

export type IndexRail = {
  Props: IndexRailRootProps;
  RootProps: IndexRailRootProps;
  Section: IndexRailSection;
};

/* -------------------------------------------------------------------------------------------------
 * Named Component
 * -----------------------------------------------------------------------------------------------*/
export { IndexRailRoot } from "./index-rail.tsx";
export type { IndexRailRootProps, IndexRailRootProps as IndexRailProps, IndexRailSection } from "./index-rail.tsx";

/* -------------------------------------------------------------------------------------------------
 * Variants
 * -----------------------------------------------------------------------------------------------*/
export { indexRailVariants } from "../../../styles/src/components/index-rail/index.ts";

export type { IndexRailVariants } from "../../../styles/src/components/index-rail/index.ts";
