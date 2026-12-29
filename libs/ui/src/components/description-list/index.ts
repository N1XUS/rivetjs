import {
  DescriptionListDetails,
  DescriptionListItem,
  DescriptionListRoot,
  DescriptionListTerm,
} from "./description-list.tsx";
import type {
  DescriptionListDetailsProps,
  DescriptionListItemProps,
  DescriptionListRootProps,
  DescriptionListTermProps,
} from "./description-list.tsx";

/** Rows of names and values, for the sums of an order or the data of a product. */
export const DescriptionList = Object.assign(DescriptionListRoot, {
  Root: DescriptionListRoot,
  Item: DescriptionListItem,
  Term: DescriptionListTerm,
  Details: DescriptionListDetails,
});

/** The props of all parts by name, such as `DescriptionList["ItemProps"]`. */
export type DescriptionList = {
  Props: DescriptionListRootProps;
  RootProps: DescriptionListRootProps;
  ItemProps: DescriptionListItemProps;
  TermProps: DescriptionListTermProps;
  DetailsProps: DescriptionListDetailsProps;
};

export {
  DescriptionListRoot,
  DescriptionListItem,
  DescriptionListTerm,
  DescriptionListDetails,
} from "./description-list.tsx";
export type {
  DescriptionListRootProps,
  DescriptionListRootProps as DescriptionListProps,
  DescriptionListItemProps,
  DescriptionListTermProps,
  DescriptionListDetailsProps,
} from "./description-list.tsx";

export { descriptionListVariants } from "../../../styles/src/components/description-list/index.ts";

export type { DescriptionListVariants } from "../../../styles/src/components/description-list/index.ts";
