// Ported from HeroUI v3.2.6 packages/react/src/components/table/table.tsx (Apache-2.0, © 2025 NextUI Inc.; modified).
import { Icon } from "@rivetjs/kit/icon";
import { useContext } from "@rivetjs/reactivity";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";
import { isSlot } from "@rivetjs/runtime/slot";
import { ChevronUp } from "lucide";

import { composeSlotClassName } from "../../utils/compose.tsx";
import { splitLive } from "../../utils/live.tsx";
import { slotsOf, TableContext } from "./context.ts";
import type { TableSortableColumnHeaderProps, TableSortDirection } from "./props.ts";

// @rivet-class-resolvers slotsOf

/** The words in the head of a column that sorts, with an arrow while the rows are sorted by it. */
export const TableSortableColumnHeader = (props: TableSortableColumnHeaderProps): JSX.Element => {
  const [local, rest] = splitLive(props, [
    "children",
    "class",
    "indicator",
    "showIndicator",
    "sortDirection",
  ]);
  const context = useContext(TableContext);
  /** Which way this column sorts now, `undefined` when the rows are sorted by another one. */
  const direction = (): TableSortDirection | undefined => {
    const given = local.sortDirection;
    return typeof given === "function" ? given() : given;
  };
  /** The arrow, or the sign of the app in an element that has the same class and attributes. */
  const sign = () => {
    const now = direction();
    if (local.showIndicator === false || !now) return null;
    const cls = slotsOf(context)?.sortableColumnIndicator();
    const own = local.indicator;
    if (own === undefined) {
      return (
        <Icon
          icon={ChevronUp}
          size={16}
          class={cls}
          data-direction={now}
          data-slot="table-sortable-column-indicator"
        />
      );
    }
    const isFunction = typeof own === "function" && !isSlot(own);
    return (
      <span class={cls} data-direction={now} data-slot="table-sortable-column-indicator">
        {isFunction ? (own as (direction: TableSortDirection) => Content)(now) : (own as Content)}
      </span>
    );
  };
  return (
    <span
      class={composeSlotClassName(slotsOf(context)?.sortableColumnHeader, local.class)}
      data-direction={direction()}
      data-slot="table-sortable-column-header"
      {...rest}
    >
      {local.children}
      {sign()}
    </span>
  );
};
