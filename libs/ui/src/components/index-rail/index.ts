import { IndexRailRoot } from "./index-rail.tsx";
import type { IndexRailRootProps, IndexRailSection } from "./index-rail.tsx";

/** Letters beside a long list that take people to a section. */
export const IndexRail = Object.assign(IndexRailRoot, {
  Root: IndexRailRoot,
});

/** The props and the section type by name, such as `IndexRail["Section"]`. */
export type IndexRail = {
  Props: IndexRailRootProps;
  RootProps: IndexRailRootProps;
  /** One section of the list and the letter that stands for it. */
  Section: IndexRailSection;
};

export { IndexRailRoot } from "./index-rail.tsx";
export type {
  IndexRailRootProps,
  IndexRailRootProps as IndexRailProps,
  IndexRailSection,
} from "./index-rail.tsx";

export { indexRailVariants } from "../../../styles/src/components/index-rail/index.ts";

export type { IndexRailVariants } from "../../../styles/src/components/index-rail/index.ts";
