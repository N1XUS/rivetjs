// Ported from HeroUI v3.2.6 packages/react/src/components/breadcrumbs/index.ts (Apache-2.0, © 2025 NextUI Inc.; modified).
import { BreadcrumbsItem, BreadcrumbsRoot } from "./breadcrumbs.tsx";
import type { BreadcrumbsItemAllProps, BreadcrumbsRootProps } from "./breadcrumbs.tsx";

/** The way from the start page to this one, as a row of links. */
export const Breadcrumbs = Object.assign(BreadcrumbsRoot, {
  Root: BreadcrumbsRoot,
  Item: BreadcrumbsItem,
});

/** The props of all parts by name, such as `Breadcrumbs["ItemProps"]`. */
export type Breadcrumbs = {
  Props: BreadcrumbsRootProps;
  RootProps: BreadcrumbsRootProps;
  ItemProps: BreadcrumbsItemAllProps;
};

export { BreadcrumbsRoot, BreadcrumbsItem };

export type {
  BreadcrumbsRootProps,
  BreadcrumbsRootProps as BreadcrumbsProps,
  BreadcrumbsItemData,
  BreadcrumbsItemProps,
  BreadcrumbsItemRenderProps,
  BreadcrumbsOverflowItem,
} from "./breadcrumbs.tsx";

export { breadcrumbsVariants } from "../../../styles/src/components/breadcrumbs/index.ts";

export type { BreadcrumbsVariants } from "../../../styles/src/components/breadcrumbs/index.ts";
