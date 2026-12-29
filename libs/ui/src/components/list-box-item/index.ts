// Ported from HeroUI v3.2.6 packages/react/src/components/list-box-item/index.ts (Apache-2.0, © 2025 NextUI Inc.; modified).
import { ListBoxItemIndicator, ListBoxItemRoot } from "./list-box-item.tsx";
import type { ListBoxItemIndicatorSpanProps, ListBoxItemRootProps } from "./list-box-item.tsx";

/** One option of a list. It can be chosen, do something, or lead to a page. */
export const ListBoxItem = Object.assign(ListBoxItemRoot, {
  Root: ListBoxItemRoot,
  Indicator: ListBoxItemIndicator,
});

/** The props of all parts by name, such as `ListBoxItem["IndicatorProps"]`. */
export type ListBoxItem = {
  Props: ListBoxItemRootProps;
  RootProps: ListBoxItemRootProps;
  IndicatorProps: ListBoxItemIndicatorSpanProps;
};

export { ListBoxItemRoot, ListBoxItemIndicator };

export type {
  ListBoxItemRootProps,
  ListBoxItemRootProps as ListBoxItemProps,
  ListBoxItemIndicatorProps,
} from "./list-box-item.tsx";

export { listboxItemVariants } from "../../../styles/src/components/list-box-item/index.ts";
export type { ListBoxItemVariants } from "../../../styles/src/components/list-box-item/index.ts";
