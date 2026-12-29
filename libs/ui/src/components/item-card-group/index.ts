import {
  ItemCardGroupDescription,
  ItemCardGroupHeader,
  ItemCardGroupRoot,
  ItemCardGroupTitle,
} from "./item-card-group.tsx";
import type {
  ItemCardGroupDescriptionProps,
  ItemCardGroupHeaderProps,
  ItemCardGroupRootProps,
  ItemCardGroupTitleProps,
} from "./item-card-group.tsx";

/** Several `ItemCard`s together, as rows on one surface or as a grid. */
export const ItemCardGroup = Object.assign(ItemCardGroupRoot, {
  Root: ItemCardGroupRoot,
  Header: ItemCardGroupHeader,
  Title: ItemCardGroupTitle,
  Description: ItemCardGroupDescription,
});

/** The props of all parts by name, such as `ItemCardGroup["TitleProps"]`. */
export type ItemCardGroup = {
  Props: ItemCardGroupRootProps;
  RootProps: ItemCardGroupRootProps;
  HeaderProps: ItemCardGroupHeaderProps;
  TitleProps: ItemCardGroupTitleProps;
  DescriptionProps: ItemCardGroupDescriptionProps;
};

export {
  ItemCardGroupRoot,
  ItemCardGroupHeader,
  ItemCardGroupTitle,
  ItemCardGroupDescription,
} from "./item-card-group.tsx";
export type {
  ItemCardGroupRootProps,
  ItemCardGroupRootProps as ItemCardGroupProps,
  ItemCardGroupStaticProps,
  ItemCardGroupHeaderProps,
  ItemCardGroupTitleProps,
  ItemCardGroupDescriptionProps,
} from "./item-card-group.tsx";

export { itemCardGroupVariants } from "../../../styles/src/components/item-card-group/index.ts";

export type { ItemCardGroupVariants } from "../../../styles/src/components/item-card-group/index.ts";
