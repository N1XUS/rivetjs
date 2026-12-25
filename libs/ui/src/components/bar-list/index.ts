import { BarListItem, BarListRoot } from "./bar-list.tsx";
import type { BarListEntry, BarListItemProps, BarListRootProps } from "./bar-list.tsx";

/* -------------------------------------------------------------------------------------------------
 * Compound Component
 * -----------------------------------------------------------------------------------------------*/
export const BarList = Object.assign(BarListRoot, {
  Root: BarListRoot,
  Item: BarListItem,
});

export type BarList = {
  Props: BarListRootProps;
  RootProps: BarListRootProps;
  ItemProps: BarListItemProps;
  Entry: BarListEntry;
};

/* -------------------------------------------------------------------------------------------------
 * Named Component
 * -----------------------------------------------------------------------------------------------*/
export { BarListItem, BarListRoot } from "./bar-list.tsx";
export type { BarListEntry, BarListFormat, BarListItemProps, BarListRootProps, BarListRootProps as BarListProps } from "./bar-list.tsx";

/* -------------------------------------------------------------------------------------------------
 * Variants
 * -----------------------------------------------------------------------------------------------*/
export { barListVariants } from "../../../styles/src/components/bar-list/index.ts";

export type { BarListVariants } from "../../../styles/src/components/bar-list/index.ts";
