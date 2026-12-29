import { Table } from "@rivetjs/cdk/table";
import { CollectionVirtualizer, TableLayout } from "@rivetjs/cdk/virtualizer";
import type { JSX } from "@rivetjs/runtime/jsx-runtime";

import { splitLive } from "../../utils/live.tsx";
import type { TableContentProps } from "./props.ts";

/** Props of a table that draws only the rows that are seen. */
interface VirtualizedTableProps extends Omit<TableContentProps, "virtualized" | "class"> {
  /** The finished class. It is not called `class`, as the build would then ship the code that merges classes (`class-merge.ts`). */
  composed?: TableContentProps["class"];
}

/** A table that draws only the rows that are seen, in a box with a size of its own. */
export default function VirtualizedTable(props: VirtualizedTableProps): JSX.Element {
  const [local, rest] = splitLive(props, ["rowHeight", "headingHeight", "initialSize", "style", "composed"]);
  // The table is made inside the virtualizer: JSX makes its elements at once in the browser.
  return (
    <CollectionVirtualizer
      layout={TableLayout}
      layoutOptions={{ rowHeight: local.rowHeight ?? 48, headingHeight: local.headingHeight ?? 48 }}
      initialSize={local.initialSize}
    >
      <Table
        data-slot="table-content"
        data-ui-virtualized="true"
        {...rest}
        class={local.composed as never}
        style={(state) => ({
          width: `${local.initialSize?.width ?? 800}px`,
          height: `${local.initialSize?.height ?? 600}px`,
          overflow: "auto",
          ...(typeof local.style === "function" ? local.style(state) : local.style),
        })}
      />
    </CollectionVirtualizer>
  );
}
