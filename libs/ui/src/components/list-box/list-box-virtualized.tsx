import { ListBox as ListBoxPrimitive } from "@rivetjs/cdk/listbox";
import type { ListBoxProps } from "@rivetjs/cdk/listbox";
import { CollectionVirtualizer, ListLayout } from "@rivetjs/cdk/virtualizer";
import type { JSX } from "@rivetjs/runtime/jsx-runtime";
import { splitLive } from "../../utils/live.tsx";

/** Props that `ListBox` hands on when it draws only the rows in view. */
type Props = Omit<ListBoxProps<object>, "class"> & {
  /** The finished class. Not named `class`, or the build would take it for one that overrides ours. */
  composed?: ListBoxProps<object>["class"];
  /** The height of every row, in px. @default 36 */
  rowHeight?: number;
  /** The size of the list on the server, which cannot measure it. */
  initialSize?: {
    /** The width of the list, in px. */
    width: number;
    /** The height of the list, in px, which decides how many rows the server draws. */
    height: number;
  };
};

/** The list that draws only the rows in view, loaded when `virtualized` asks for it. */
export default function VirtualizedListBox(props: Props): JSX.Element {
  const [local, rest] = splitLive(props, ["rowHeight", "initialSize", "composed"]);
  return (
    <CollectionVirtualizer
      layout={ListLayout}
      layoutOptions={{ rowSize: local.rowHeight ?? 36 }}
      initialSize={local.initialSize}
    >
      <ListBoxPrimitive
        data-slot="list-box"
        data-ui-virtualized="true"
        {...rest}
        class={local.composed as never}
      />
    </CollectionVirtualizer>
  );
}
