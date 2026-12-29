import {
  ItemCardAction,
  ItemCardContent,
  ItemCardDescription,
  ItemCardIcon,
  ItemCardIndicator,
  ItemCardRoot,
  ItemCardTitle,
} from "./item-card.tsx";
import type { ItemCardPartProps, ItemCardRootProps, ItemCardTextProps } from "./item-card.tsx";

/** One row about one thing: icon, title with a description, and a switch or a button at the end. */
export const ItemCard = Object.assign(ItemCardRoot, {
  Root: ItemCardRoot,
  Icon: ItemCardIcon,
  Content: ItemCardContent,
  Title: ItemCardTitle,
  Description: ItemCardDescription,
  Action: ItemCardAction,
  Indicator: ItemCardIndicator,
});

/** The props of all parts by name, such as `ItemCard["RootProps"]`. */
export type ItemCard = {
  Props: ItemCardRootProps;
  RootProps: ItemCardRootProps;
  PartProps: ItemCardPartProps;
  TextProps: ItemCardTextProps;
};

export {
  ItemCardRoot,
  ItemCardIcon,
  ItemCardContent,
  ItemCardTitle,
  ItemCardDescription,
  ItemCardAction,
  ItemCardIndicator,
} from "./item-card.tsx";
export { ItemCardCollectionContext } from "./item-card-collection.ts";
export type {
  ItemCardRootProps,
  ItemCardRootProps as ItemCardProps,
  ItemCardPartProps,
  ItemCardTextProps,
} from "./item-card.tsx";
export type { ItemCardCollectionContextValue } from "./item-card-collection.ts";
export type { ItemCardRowProps } from "./item-card-row.tsx";

export { itemCardVariants } from "../../../styles/src/components/item-card/index.ts";

export type { ItemCardVariants } from "../../../styles/src/components/item-card/index.ts";
