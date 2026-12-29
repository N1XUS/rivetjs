import { GridList as GridListPrimitive, GridListItem as GridListItemPrimitive } from "@rivetjs/cdk/grid-list";
import type {
  GridListItemProps as GridListItemPrimitiveProps,
  GridListItemRenderProps,
  GridListProps as GridListPrimitiveProps,
  GridListRenderProps,
} from "@rivetjs/cdk/grid-list";
import { CollectionVirtualizer, ListLayout } from "@rivetjs/cdk/virtualizer";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import type { ListViewVariants } from "../../../styles/src/components/list-view/index.ts";
import { listViewVariants } from "../../../styles/src/components/list-view/index.ts";
import { composeSlotClassName, composeTwRenderProps } from "../../utils/compose.tsx";
import { splitLive } from "../../utils/live.tsx";
import { CheckboxRoot } from "../checkbox/checkbox.tsx";

const SLOTS = listViewVariants();

/** Props of the list with rich rows. */
interface ListViewRootProps<T extends object = object>
  extends Omit<GridListPrimitiveProps<T>, "layout">, ListViewVariants {
  /**
   * Draws only the rows in view, for lists with hundreds of rows. Give the list a fixed height.
   * @default false
   */
  virtualized?: boolean;
  /** The height of every row in px, needed with `virtualized`. @default 48 */
  rowHeight?: number;
  /**
   * The size of a `virtualized` list on the server, which cannot measure it.
   * @default { width: 800, height: 600 }
   */
  initialSize?: {
    /** The width of the list, in px. */
    width: number;
    /** The height of the list, in px, which decides how many rows the server draws. */
    height: number;
  };
}

/** A list of rich rows that people walk through by arrow keys, select and open. Rows may hold buttons. */
function ListViewRoot<T extends object>(props: ListViewRootProps<T>): JSX.Element {
  const [local, rest] = splitLive(props, ["class", "variant", "virtualized", "rowHeight", "initialSize"]);
  const variant = local.variant ?? "primary";
  const cls = composeTwRenderProps(local.class as never, listViewVariants({ variant }).base()) as
    string | ((values: GridListRenderProps) => string);
  // Not kept in a variable: the list has to be made inside of the virtualizer to find its context.
  if (!local.virtualized)
    return (
      <GridListPrimitive
        data-slot="list-view"
        data-variant={variant}
        {...(rest as object)}
        layout="stack"
        class={cls as never}
      />
    );
  return (
    <CollectionVirtualizer
      layout={ListLayout}
      layoutOptions={{ rowSize: local.rowHeight ?? 48 }}
      initialSize={local.initialSize}
    >
      <GridListPrimitive
        data-slot="list-view"
        data-variant={variant}
        {...(rest as object)}
        layout="stack"
        class={cls as never}
      />
    </CollectionVirtualizer>
  );
}

/** Props of one row of the list. */
type ListViewItemProps<T extends object = object> = GridListItemPrimitiveProps<T> & {
  /** The parts of the row, or a function that gets the state of the row and returns them. */
  children?: Content | ((values: GridListItemRenderProps) => Content);
};

/** One row. It gets a checkbox in front as soon as the list has a `selectionMode`. */
function ListViewItem<T extends object>(props: ListViewItemProps<T>): JSX.Element {
  const [local, rest] = splitLive(props, ["class", "children"]);
  const children = local.children;
  const cls = composeTwRenderProps(local.class as never, SLOTS.item()) as
    string | ((values: GridListItemRenderProps) => string);
  return (
    <GridListItemPrimitive data-slot="list-view-item" {...(rest as object)} class={cls as never}>
      {(values: GridListItemRenderProps) => (
        <>
          {values.selectionMode !== "none" ? (
            <span class={SLOTS.selectionCell()} data-slot="list-view-selection-cell">
              {/* `secondary`: made for a surface. The default box has the colour of the row in dark themes. */}
              <CheckboxRoot slot="selection" variant="secondary" />
            </span>
          ) : null}
          {typeof children === "function"
            ? (children as (values: GridListItemRenderProps) => Content)(values)
            : children}
        </>
      )}
    </GridListItemPrimitive>
  );
}

/** Props of a plain part that is drawn as a `div`. */
type DivProps = Omit<JSX.IntrinsicElements["div"], "class" | "children"> & {
  /** Added to our classes, and wins over them. */
  class?: string;
  /** What stands in this part, in your order. */
  children?: Content;
};
/** Props of a part that is a piece of text, drawn as a `span`. */
type SpanProps = Omit<JSX.IntrinsicElements["span"], "class" | "children"> & {
  /** Added to our classes, and wins over them. */
  class?: string;
  /** The text of this part, cut off when it is too long. */
  children?: Content;
};

/** Holds title and description of a row below each other. */
const ListViewItemContent = (props: DivProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class", "children"]);
  return (
    <div
      class={composeSlotClassName(SLOTS.itemContent, local.class)}
      data-slot="list-view-item-content"
      {...rest}
    >
      {local.children}
    </div>
  );
};

/** The name of the row, in one line. */
const ListViewTitle = (props: SpanProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class", "children"]);
  return (
    <span class={composeSlotClassName(SLOTS.title, local.class)} data-slot="list-view-title" {...rest}>
      {local.children}
    </span>
  );
};

/** The quieter text below the name of the row, in one line. */
const ListViewDescription = (props: SpanProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class", "children"]);
  return (
    <span
      class={composeSlotClassName(SLOTS.description, local.class)}
      data-slot="list-view-description"
      {...rest}
    >
      {local.children}
    </span>
  );
};

/** The place at the end of a row for buttons or a menu. Tab reaches them. */
const ListViewItemAction = (props: DivProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class", "children"]);
  return (
    <div
      class={composeSlotClassName(SLOTS.itemAction, local.class)}
      data-slot="list-view-item-action"
      {...rest}
    >
      {local.children}
    </div>
  );
};

/** What stands in place of the rows when there are none. Return it from `renderEmptyState` of the list. */
const ListViewEmptyState = (props: DivProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class", "children"]);
  return (
    <div
      class={composeSlotClassName(SLOTS.emptyState, local.class)}
      data-slot="list-view-empty-state"
      {...rest}
    >
      {local.children}
    </div>
  );
};

export {
  ListViewRoot,
  ListViewItem,
  ListViewItemContent,
  ListViewTitle,
  ListViewDescription,
  ListViewItemAction,
  ListViewEmptyState,
};
export type {
  ListViewRootProps,
  ListViewItemProps,
  DivProps as ListViewDivProps,
  SpanProps as ListViewSpanProps,
};
