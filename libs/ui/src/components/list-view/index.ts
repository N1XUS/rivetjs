import {
  ListViewDescription,
  ListViewEmptyState,
  ListViewItem,
  ListViewItemAction,
  ListViewItemContent,
  ListViewRoot,
  ListViewTitle,
} from "./list-view.tsx";
import type {
  ListViewDivProps,
  ListViewItemProps,
  ListViewRootProps,
  ListViewSpanProps,
} from "./list-view.tsx";

/** A list of rich rows to walk through, select and open, with buttons in the rows. */
export const ListView = Object.assign(ListViewRoot, {
  Root: ListViewRoot,
  Item: ListViewItem,
  ItemContent: ListViewItemContent,
  Title: ListViewTitle,
  Description: ListViewDescription,
  ItemAction: ListViewItemAction,
  EmptyState: ListViewEmptyState,
});

/** The props of all parts by name, such as `ListView["ItemProps"]`. */
export type ListView = {
  Props: ListViewRootProps;
  RootProps: ListViewRootProps;
  ItemProps: ListViewItemProps;
  DivProps: ListViewDivProps;
  SpanProps: ListViewSpanProps;
};

export {
  ListViewRoot,
  ListViewItem,
  ListViewItemContent,
  ListViewTitle,
  ListViewDescription,
  ListViewItemAction,
  ListViewEmptyState,
} from "./list-view.tsx";
export type {
  ListViewRootProps,
  ListViewRootProps as ListViewProps,
  ListViewItemProps,
  ListViewDivProps,
  ListViewSpanProps,
} from "./list-view.tsx";

export { listViewVariants } from "../../../styles/src/components/list-view/index.ts";

export type { ListViewVariants } from "../../../styles/src/components/list-view/index.ts";
