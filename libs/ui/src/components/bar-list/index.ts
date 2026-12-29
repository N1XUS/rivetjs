import { BarListItem, BarListRoot } from "./bar-list.tsx";
import type { BarListEntry, BarListItemProps, BarListLinkProps, BarListRootProps } from "./bar-list.tsx";

/** A ranked list with a bar behind each row, such as the most visited pages. */
export const BarList = Object.assign(BarListRoot, {
  Root: BarListRoot,
  Item: BarListItem,
});

/** The props of all parts by name, such as `BarList["ItemProps"]`. */
export type BarList = {
  Props: BarListRootProps;
  RootProps: BarListRootProps;
  ItemProps: BarListItemProps;
  /** One row of `items`: its name, value and link. */
  Entry: BarListEntry;
  LinkProps: BarListLinkProps;
};

export { BarListItem, BarListRoot } from "./bar-list.tsx";
export type {
  BarListEntry,
  BarListFormat,
  BarListItemProps,
  BarListLinkProps,
  BarListRootProps,
  BarListRootProps as BarListProps,
} from "./bar-list.tsx";

export { barListVariants } from "../../../styles/src/components/bar-list/index.ts";

export type { BarListVariants } from "../../../styles/src/components/bar-list/index.ts";
