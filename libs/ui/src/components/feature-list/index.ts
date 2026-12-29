import { FeatureListItem, FeatureListRoot } from "./feature-list.tsx";
import type { FeatureListItemProps, FeatureListRootProps } from "./feature-list.tsx";

/** A list of short lines with an icon in front, for what a plan or a product includes. */
export const FeatureList = Object.assign(FeatureListRoot, {
  Root: FeatureListRoot,
  Item: FeatureListItem,
});

/** The props of all parts by name, such as `FeatureList["ItemProps"]`. */
export type FeatureList = {
  Props: FeatureListRootProps;
  RootProps: FeatureListRootProps;
  ItemProps: FeatureListItemProps;
};

export { FeatureListRoot, FeatureListItem } from "./feature-list.tsx";
export type {
  FeatureListRootProps,
  FeatureListRootProps as FeatureListProps,
  FeatureListItemProps,
} from "./feature-list.tsx";

export { featureListVariants } from "../../../styles/src/components/feature-list/index.ts";

export type { FeatureListVariants } from "../../../styles/src/components/feature-list/index.ts";
