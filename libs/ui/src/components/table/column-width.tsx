// Ported from HeroUI v3.2.6 packages/react/src/components/table/table.tsx (Apache-2.0, © 2025 NextUI Inc.; modified).
import { ColumnResizer, ResizableTableContainer } from "@rivetjs/cdk/table";
import { useContext } from "@rivetjs/reactivity";
import type { JSX } from "@rivetjs/runtime/jsx-runtime";

import { cx } from "../../../styles/src/utils/tv.ts";
import { splitLive } from "../../utils/live.tsx";
import { slotsOf, TableContext } from "./context.ts";
import type { TableColumnResizerProps, TableResizableContainerProps } from "./props.ts";
import { stateClass } from "../../utils/state-class.tsx";

/** The box around a `Table.Content` whose columns can change their width. It scrolls when they need more than there is. */
export const TableResizableContainer = (props: TableResizableContainerProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class"]);
  return (
    <ResizableTableContainer
      class={cx("table__resizable-container", local.class) ?? undefined}
      data-slot="table-resizable-container"
      {...rest}
    />
  );
};

/** The handle at the end of a column, for a pointer and for the arrow keys. It stands inside a `Table.Column`. */
export const TableColumnResizer = (props: TableColumnResizerProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class"]);
  const context = useContext(TableContext);
  const cls = stateClass(local, () => slotsOf(context)?.columnResizer());
  return <ColumnResizer class={cls} data-slot="table-column-resizer" {...rest} />;
};
