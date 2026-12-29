// Ported from HeroUI v3.2.6 packages/react/src/components/table/table.tsx (Apache-2.0, © 2025 NextUI Inc.; modified).
import { TableLoadMoreItem as CdkTableLoadMoreItem } from "@rivetjs/cdk/table";
import { useContext } from "@rivetjs/reactivity";
import type { JSX } from "@rivetjs/runtime/jsx-runtime";

import { composeSlotClassName } from "../../utils/compose.tsx";
import { dom } from "../../utils/dom.tsx";
import { splitLive } from "../../utils/live.tsx";
import { slotsOf, TableContext } from "./context.ts";
import type {
  TableLoadMoreContentDivProps,
  TableLoadMoreContentProps,
  TableLoadMoreItemProps,
} from "./props.ts";

// @rivet-class-resolvers slotsOf

/** The last row of the body, which asks for more (`onLoadMore`) when it comes into sight. */
export const TableLoadMoreItem = (props: TableLoadMoreItemProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class"]);
  const context = useContext(TableContext);
  return (
    <CdkTableLoadMoreItem
      class={composeSlotClassName(slotsOf(context)?.loadMore, local.class)}
      data-slot="table-load-more"
      {...rest}
    />
  );
};

/** What stands in that row while more is loaded, in the middle. */
export const TableLoadMoreContent = <E extends keyof JSX.IntrinsicElements = "div">(
  props: TableLoadMoreContentProps<E> & JSX.IntrinsicElements[E],
): JSX.Element => {
  const [local, rest] = splitLive(props as TableLoadMoreContentDivProps, ["class"]);
  const context = useContext(TableContext);
  return (
    <dom.div
      class={composeSlotClassName(slotsOf(context)?.loadMoreContent, local.class)}
      data-slot="table-load-more-content"
      {...rest}
    />
  );
};
