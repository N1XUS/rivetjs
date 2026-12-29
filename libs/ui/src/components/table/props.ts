// Ported from HeroUI v3.2.6 packages/react/src/components/table/table.tsx (Apache-2.0, © 2025 NextUI Inc.; modified).
import type { Key } from "@rivetjs/cdk/collections/types";
import type {
  CellProps,
  ColumnProps,
  ColumnResizerProps,
  ResizableTableContainerProps,
  RowProps,
  TableBodyProps as CdkTableBodyProps,
  TableHeaderProps as CdkTableHeaderProps,
  TableLoadMoreItemProps as CdkTableLoadMoreItemProps,
  TableProps,
} from "@rivetjs/cdk/table";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import type { TableVariants } from "../../../styles/src/components/table/index.ts";
import type { DOMRenderProps } from "../../utils/dom.tsx";

/** The names of all HTML and SVG elements, one of which a part can be drawn as. */
type Tag = keyof JSX.IntrinsicElements;

/** One column of a table that is made of `columns` and `items`. */
export interface TableColumnDef {
  /** Names the column, and the field of an item that its cells show. */
  id: Key;
  /** What stands in the head of the column. */
  name: Content;
  /** Lets the cells of this column name their row for screen readers. */
  isRowHeader?: boolean;
  /** Makes a button of the head, which sorts by this column (`sortDescriptor` and `onSortChange` of the root). */
  allowsSorting?: boolean;
  /** The name as plain text, for a head that is not text. */
  textValue?: string;
}

/** The props that a root with a name or `columns` hands on to its `Table.Content`. */
export const CONTENT_KEYS = [
  "aria-label",
  "aria-labelledby",
  "aria-describedby",
  "selectionMode",
  "selectionBehavior",
  "selectedKeys",
  "defaultSelectedKeys",
  "onSelectionChange",
  "disallowEmptySelection",
  "disabledKeys",
  "disabledBehavior",
  "sortDescriptor",
  "onSortChange",
  "expandedKeys",
  "defaultExpandedKeys",
  "onExpandedChange",
  "treeColumn",
  "onRowAction",
  "onCellAction",
  "keyboardNavigationBehavior",
  "escapeKeyBehavior",
  "shouldSelectOnPressUp",
  "disallowTypeAhead",
  "virtualized",
  "rowHeight",
  "headingHeight",
  "initialSize",
] as const;

/** The name and the description of a table, which its forms check for themselves. */
type NameKey = "aria-label" | "aria-labelledby" | "aria-describedby";

/** What a root takes for its `Table.Content`, apart from the name. */
type ForContent = Pick<TableContentProps, Exclude<(typeof CONTENT_KEYS)[number], NameKey>>;

/** The props that every form of the root has. */
interface TableRootBaseProps<E extends Tag = "div"> extends DOMRenderProps<E, undefined> {
  /** Added to our classes, and wins over them. */
  class?: string;
  /** The look: rows on a surface with a head of its own, or plain rows. @default "primary" */
  variant?: TableVariants["variant"];
  /**
   * Rows move to their new places when `items` change (a sort, a delete) or a row unfolds. `false`: they jump. Another page and new data
   * are there at once anyway. Rows written by hand (no `items`) move only with `true`. @default true
   */
  isAnimated?: boolean;
}

/** A root that you fill with the parts yourself. */
export interface TableCompoundProps<E extends Tag = "div"> extends TableRootBaseProps<E> {
  /** The parts, in your order, `Table.ScrollContainer` first. */
  children?: Content;
}

/**
 * A root that makes `Table.ScrollContainer` and `Table.Content` itself, because it has `columns` or a name. That is decided once. It takes
 * the props of the content too.
 */
interface TableAutoBaseProps extends TableRootBaseProps, Partial<ForContent> {
  /** What stands below the rows, in a `Table.Footer`. */
  footer?: Content;
}

/** A name written in the root. */
interface NamedByText {
  /** The name of the table for screen readers. */
  "aria-label": string;
}

/** A name that stands somewhere on the page. */
interface NamedByElement {
  /** The id of the element that names the table. */
  "aria-labelledby": string;
}

/** A root with a name and no data: the children are the head and the body. */
export type TableNamedProps = TableAutoBaseProps & {
  /** Not in this form: with them the root makes the rows itself. */
  columns?: undefined;
  /** Not in this form: they need `columns` beside them. */
  items?: undefined;
  /** `Table.Header` and `Table.Body`, in this order. */
  children?: Content;
} & (NamedByText | NamedByElement);

/** A root that makes everything of `columns` and `items`. */
export interface TableAutoProps<T extends object = object> extends TableAutoBaseProps {
  /** The columns, for the head and for the cells. */
  columns: Iterable<TableColumnDef>;
  /** The rows, one for each item. */
  items?: Iterable<T>;
  /** Draws the row of an item (`(item) => <Table.Row>…`). @default a cell with `item[column.id]` for each column */
  children?: (item: T) => Content;
}

/** Props of the root, in one of its three forms. */
export type TableRootProps<E extends Tag = "div", T extends object = object> =
  TableCompoundProps<E> | TableNamedProps | TableAutoProps<T>;

/** Props of the root as a `div`, which it is unless you say otherwise. */
export type TableRootDivProps = (TableCompoundProps | TableNamedProps | TableAutoProps) &
  Omit<JSX.IntrinsicElements["div"], keyof TableAutoBaseProps | "children" | "columns" | "items">;

/** The attributes of a `div` that mean nothing else on a root with a name or data. */
export type TableRootAttributes = Omit<JSX.IntrinsicElements["div"], "children" | keyof ForContent>;

/** Props of the box that scrolls a wide table sideways. */
export interface TableScrollContainerProps<E extends Tag = "div"> extends DOMRenderProps<E, undefined> {
  /** The `Table.Content`, alone or in a `Table.ResizableContainer`. */
  children?: Content;
  /** Added to our classes, and wins over them. */
  class?: string;
}

/** Props of the box as a `div`, which it is unless you say otherwise. */
export type TableScrollContainerDivProps = TableScrollContainerProps &
  Omit<JSX.IntrinsicElements["div"], keyof TableScrollContainerProps>;

/** The size of the box that a table with `virtualized` scrolls in. */
interface BoxSize {
  /** Width of the box in px. */
  width: number;
  /** Height of the box in px. */
  height: number;
}

/** Props of the table itself: name, selection, sorting, keys. */
export interface TableContentProps extends TableProps {
  /** Draws only the rows that are seen, for thousands of them. */
  virtualized?: boolean;
  /** Height of each row in px, together with `virtualized`. @default 48 */
  rowHeight?: number;
  /** Height of the head in px, together with `virtualized`. @default 48 */
  headingHeight?: number;
  /** Size in px, together with `virtualized`, also for the rows that the server draws. @default { width: 800, height: 600 } */
  initialSize?: BoxSize;
}

/** Props of the head, with columns as children or from `columns`. */
export interface TableHeaderProps<T extends object = object> extends CdkTableHeaderProps<T> {}

/** Props of one column in the head. */
export interface TableColumnProps extends ColumnProps {}

/** Props of the body, with rows as children or from `items`. */
export interface TableBodyProps<T extends object = object> extends CdkTableBodyProps<T> {}

/** Props of one row, with cells as children or from `columns`. */
export interface TableRowProps<T extends object = object> extends RowProps<T> {}

/** Props of one cell in a row. */
export interface TableCellProps extends CellProps {}

/** Props of what stands below the table. */
export interface TableFooterProps<E extends Tag = "div"> extends DOMRenderProps<E, undefined> {
  /** Anything of yours, such as a `Pagination`. */
  children?: Content;
  /** Added to our classes, and wins over them. */
  class?: string;
}

/** Props of the footer as a `div`, which it is unless you say otherwise. */
export type TableFooterDivProps = TableFooterProps &
  Omit<JSX.IntrinsicElements["div"], keyof TableFooterProps>;

/** Props of the box around a table whose columns can change their width. */
export interface TableResizableContainerProps extends ResizableTableContainerProps {}

/** Props of the handle at the end of a column. */
export interface TableColumnResizerProps extends ColumnResizerProps {}

/** Props of the last row, which asks for more when it comes into sight. */
export interface TableLoadMoreItemProps extends CdkTableLoadMoreItemProps {}

/** Props of what stands in the last row while more is loaded. */
export interface TableLoadMoreContentProps<E extends Tag = "div"> extends DOMRenderProps<E, undefined> {
  /** Anything of yours, such as a `Spinner`. */
  children?: Content;
  /** Added to our classes, and wins over them. */
  class?: string;
}

/** Props of that content as a `div`, which it is unless you say otherwise. */
export type TableLoadMoreContentDivProps = TableLoadMoreContentProps &
  Omit<JSX.IntrinsicElements["div"], keyof TableLoadMoreContentProps>;

/** Which way the rows are sorted by a column. */
export type TableSortDirection = "ascending" | "descending";

/** Props of the words and the arrow in the head of a column that sorts. */
export interface TableSortableColumnHeaderProps extends Omit<JSX.IntrinsicElements["span"], "children"> {
  /** The name of the column, beside the arrow. */
  children?: Content;
  /** Added to our classes, and wins over them. */
  class?: string;
  /** Which way this column sorts now. Pass on the `sortDirection` that a function child of `Table.Column` gets, or its value. */
  sortDirection?: TableSortDirection | (() => TableSortDirection | undefined);
  /** Whether an arrow shows while the rows are sorted by this column. @default true */
  showIndicator?: boolean;
  /**
   * A sign of yours in place of the arrow, or a function that gets the direction. It stands in a `span` that has the class and the
   * `data-direction` of the arrow.
   */
  indicator?: Content | ((direction: TableSortDirection) => Content);
}
