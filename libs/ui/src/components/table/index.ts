// Ported from HeroUI v3.2.6 packages/react/src/components/table/index.ts (Apache-2.0, © 2025 NextUI Inc.; modified).
import { TableColumnResizer, TableResizableContainer } from "./column-width.tsx";
import { TableLoadMoreContent, TableLoadMoreItem } from "./load-more.tsx";
import type {
  TableBodyProps,
  TableCellProps,
  TableColumnDef,
  TableColumnProps,
  TableColumnResizerProps,
  TableContentProps,
  TableFooterDivProps,
  TableHeaderProps,
  TableLoadMoreContentDivProps,
  TableLoadMoreItemProps,
  TableResizableContainerProps,
  TableRootDivProps,
  TableRowProps,
  TableScrollContainerDivProps,
  TableSortableColumnHeaderProps,
} from "./props.ts";
import { TableSortableColumnHeader } from "./sort-header.tsx";
import {
  TableBody,
  TableCell,
  TableCollection,
  TableColumn,
  TableContent,
  TableFooter,
  TableHeader,
  TableRoot,
  TableRow,
  TableScrollContainer,
} from "./table.tsx";

/** Rows and columns, to read, or to sort, choose and change. */
export const Table = Object.assign(TableRoot, {
  Body: TableBody,
  Cell: TableCell,
  Collection: TableCollection,
  Column: TableColumn,
  ColumnResizer: TableColumnResizer,
  Content: TableContent,
  Footer: TableFooter,
  Header: TableHeader,
  LoadMore: TableLoadMoreItem,
  LoadMoreContent: TableLoadMoreContent,
  ResizableContainer: TableResizableContainer,
  Root: TableRoot,
  Row: TableRow,
  ScrollContainer: TableScrollContainer,
  SortableColumnHeader: TableSortableColumnHeader,
});

/** The props of all parts by name, such as `Table["RowProps"]`. */
export type Table = {
  Props: TableRootDivProps;
  RootProps: TableRootDivProps;
  ScrollContainerProps: TableScrollContainerDivProps;
  ContentProps: TableContentProps;
  HeaderProps: TableHeaderProps;
  ColumnProps: TableColumnProps;
  /** One entry in the `columns` of a table that is made of data. */
  ColumnDef: TableColumnDef;
  ColumnResizerProps: TableColumnResizerProps;
  BodyProps: TableBodyProps;
  RowProps: TableRowProps;
  CellProps: TableCellProps;
  FooterProps: TableFooterDivProps;
  LoadMoreProps: TableLoadMoreItemProps;
  LoadMoreContentProps: TableLoadMoreContentDivProps;
  ResizableContainerProps: TableResizableContainerProps;
  SortableColumnHeaderProps: TableSortableColumnHeaderProps;
};

export {
  TableRoot,
  TableScrollContainer,
  TableContent,
  TableHeader,
  TableColumn,
  TableColumnResizer,
  TableBody,
  TableRow,
  TableCell,
  TableFooter,
  TableCollection,
  TableLoadMoreItem,
  TableLoadMoreContent,
  TableResizableContainer,
  TableSortableColumnHeader,
};

export type {
  TableColumnDef,
  TableRootProps,
  TableRootProps as TableProps,
  TableScrollContainerProps,
  TableContentProps,
  TableHeaderProps,
  TableColumnProps,
  TableColumnResizerProps,
  TableBodyProps,
  TableRowProps,
  TableCellProps,
  TableFooterProps,
  TableLoadMoreItemProps,
  TableLoadMoreContentProps,
  TableResizableContainerProps,
  TableSortableColumnHeaderProps,
  TableSortDirection,
} from "./props.ts";

export { tableVariants } from "../../../styles/src/components/table/index.ts";

export type { TableVariants } from "../../../styles/src/components/table/index.ts";
