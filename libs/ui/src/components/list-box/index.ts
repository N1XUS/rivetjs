// Ported from HeroUI v3.2.6 packages/react/src/components/list-box/index.ts (Apache-2.0, © 2025 NextUI Inc.; modified).
import { ListBoxItem, ListBoxItemIndicator } from "../list-box-item/index.ts";
import type { ListBoxItemRootProps } from "../list-box-item/index.ts";
import { ListBoxSection } from "../list-box-section/index.ts";
import type { ListBoxSectionRootProps } from "../list-box-section/index.ts";
import { ListBoxRoot } from "./list-box.tsx";
import type { ListBoxRootProps } from "./list-box.tsx";

/** A list of options that is always open, with one or several of them selected. */
export const ListBox = Object.assign(ListBoxRoot, {
  Root: ListBoxRoot,
  Item: ListBoxItem,
  ItemIndicator: ListBoxItemIndicator,
  Section: ListBoxSection,
});

/** The props of all parts by name, such as `ListBox["ItemProps"]`. */
export type ListBox = {
  Props: ListBoxRootProps;
  RootProps: ListBoxRootProps;
  ItemProps: ListBoxItemRootProps;
  SectionProps: ListBoxSectionRootProps;
};

export { ListBoxRoot };

export type { ListBoxRootProps, ListBoxRootProps as ListBoxProps } from "./list-box.tsx";

export { listboxVariants } from "../../../styles/src/components/list-box/index.ts";

export type { ListBoxVariants } from "../../../styles/src/components/list-box/index.ts";
