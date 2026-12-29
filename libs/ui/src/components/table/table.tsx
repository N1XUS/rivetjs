// Ported from HeroUI v3.2.6 packages/react/src/components/table/table.tsx (Apache-2.0, © 2025 NextUI Inc.; modified).
import { Collection } from "@rivetjs/cdk/collections/components";
import {
  Cell,
  Column,
  Row,
  Table,
  TableBody as CdkTableBody,
  TableHeader as CdkTableHeader,
} from "@rivetjs/cdk/table";
import type { ColumnRenderProps } from "@rivetjs/cdk/table";
import { useContext } from "@rivetjs/reactivity";
import { lazyComponent, Provider } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";
import { isSlot } from "@rivetjs/runtime/slot";

import { composeSlotClassName } from "../../utils/compose.tsx";
import { dom } from "../../utils/dom.tsx";
import { moveRows } from "../../utils/list-motion.ts";
import { hasLiveProp, splitLive } from "../../utils/live.tsx";
import { slotsFor, slotsOf, TableContext } from "./context.ts";
import type { TableContextValue } from "./context.ts";
import {
  isNativeTable,
  NativeBody,
  NativeCell,
  NativeColumn,
  NativeContent,
  NativeHeader,
  NativeRoot,
  NativeRow,
} from "./native.tsx";
import { CONTENT_KEYS } from "./props.ts";
import type {
  TableAutoProps,
  TableBodyProps,
  TableCellProps,
  TableColumnDef,
  TableColumnProps,
  TableCompoundProps,
  TableContentProps,
  TableFooterDivProps,
  TableFooterProps,
  TableHeaderProps,
  TableNamedProps,
  TableRootAttributes,
  TableRootDivProps,
  TableRowProps,
  TableScrollContainerDivProps,
  TableScrollContainerProps,
} from "./props.ts";
import { TableSortableColumnHeader } from "./sort-header.tsx";
import { stateClass } from "../../utils/state-class.tsx";

// The build looks for the parts of this line in this file, and only they may call each other outside of a `Table`: they have to stay here.
// @rivet-native TableRoot(children,class,variant,columns,items,footer,id,isAnimated) TableScrollContainer(children,class,id) TableContent(children,class,id) TableHeader(children,class) TableColumn(children,class,id,isRowHeader,textValue) TableBody(children,class) TableRow(children,class,id,textValue) TableCell(children,class,id,textValue,colSpan) TableFooter(children,class,id)
// @rivet-class-resolvers slotsFor slotsOf

/** All props that some form of the root has, to read them before the form is known. */
type AnyRootProps = Omit<TableRootDivProps, "children" | "columns" | "items" | "footer"> & {
  /** The parts, or a function that draws the row of an item. */
  children?: Content | ((item: object) => Content);
  /** The columns, for a table that is made of data. */
  columns?: Iterable<TableColumnDef>;
  /** The rows, for a table that is made of data. */
  items?: Iterable<object>;
  /** What stands below the rows. */
  footer?: Content;
  /** The mark of the build for a table that could do without script. Never rendered. */
  $native?: unknown;
};

/** What the parts read from the root. Plain values, unless one of them can change. */
const contextOf = (local: Pick<AnyRootProps, "variant" | "isAnimated">): TableContextValue => {
  if (!hasLiveProp(local, ["variant", "isAnimated"])) {
    return { inTable: true, variant: local.variant, isAnimated: local.isAnimated };
  }
  return {
    inTable: true,
    /** The look, read anew each time. */
    get variant() {
      return local.variant;
    },
    /** Whether rows move, read anew each time. */
    get isAnimated() {
      return local.isAnimated;
    },
  };
};

// One signature for each form. In one for all of them TypeScript gives up on the parts ("too complex to represent").
/**
 * Rows and columns: your parts as children, or everything made of `columns` and `items`. A table that only shows something is a plain
 * `table` and ships no script.
 */
export function TableRoot<T extends object = object>(
  props: TableAutoProps<T> & TableRootAttributes,
): JSX.Element;
export function TableRoot<E extends keyof JSX.IntrinsicElements = "div">(
  props: TableCompoundProps<E> & JSX.IntrinsicElements[E],
): JSX.Element;
export function TableRoot(props: TableNamedProps & TableRootAttributes): JSX.Element;
/** The root of all three forms. Which one it is, is decided once. */
export function TableRoot(props: TableRootDivProps): JSX.Element {
  if (isNativeTable(props)) return <NativeRoot given={props} />;
  const [local, others] = splitLive(props as AnyRootProps, [
    "children",
    "class",
    "columns",
    "footer",
    "isAnimated",
    "items",
    "variant",
    "$native",
  ]);
  const isAuto =
    local.columns !== undefined ||
    others["aria-label"] !== undefined ||
    others["aria-labelledby"] !== undefined;
  const [contentProps, rest] = isAuto ? splitLive(others, CONTENT_KEYS as never) : [{}, others];

  const children = local.children;
  /** The head of a column: its name, with an arrow when it sorts. */
  const head = (column: TableColumnDef) =>
    column.allowsSorting
      ? ({ sortDirection }: Pick<ColumnRenderProps, "sortDirection">) => (
          <TableSortableColumnHeader sortDirection={sortDirection}>{column.name}</TableSortableColumnHeader>
        )
      : column.name;
  /** The row of an item, with a cell for each column. */
  const plainRow = (item: object) => (
    <TableRow columns={local.columns}>
      {(column: TableColumnDef) => (
        <TableCell>{(item as Record<PropertyKey, unknown>)[column.id] as Content}</TableCell>
      )}
    </TableRow>
  );
  /** Head and body: the ones of the app, or made of its data. */
  const headAndBody = (): Content => {
    if (local.columns === undefined) return children as Content;
    const row = typeof children === "function" && !isSlot(children) ? children : plainRow;
    return (
      <>
        <TableHeader columns={local.columns}>
          {(column: TableColumnDef) => (
            // `children` as a prop: as a JSX child it would become an accessor, and not the function that the column calls.
            <TableColumn
              allowsSorting={column.allowsSorting}
              children={head(column)}
              id={column.id}
              isRowHeader={column.isRowHeader}
              textValue={column.textValue}
            />
          )}
        </TableHeader>
        <TableBody items={local.items as Iterable<object>}>{row}</TableBody>
      </>
    );
  };
  /** A function, as JSX makes its elements at once and they have to be made inside the provider. */
  const content = () => (
    <dom.div
      class={slotsFor(local.variant).base({ class: local.class })}
      data-slot="table"
      {...(rest as JSX.IntrinsicElements["div"])}
    >
      {isAuto ? (
        <>
          <TableScrollContainer>
            <TableContent {...(contentProps as TableContentProps)}>{headAndBody()}</TableContent>
          </TableScrollContainer>
          {local.footer !== undefined && <TableFooter>{local.footer}</TableFooter>}
        </>
      ) : (
        (children as Content)
      )}
    </dom.div>
  );
  return (
    <Provider token={TableContext} value={contextOf(local)}>
      {content()}
    </Provider>
  );
}

/** The box that scrolls a table which is wider than the room there is. */
export const TableScrollContainer = <E extends keyof JSX.IntrinsicElements = "div">(
  props: TableScrollContainerProps<E> & JSX.IntrinsicElements[E],
): JSX.Element => {
  const [local, rest] = splitLive(props as TableScrollContainerDivProps, ["class"]);
  const context = useContext(TableContext);
  return (
    <dom.div
      class={composeSlotClassName(slotsOf(context)?.scrollContainer, local.class)}
      data-slot="table-scroll-container"
      {...rest}
    />
  );
};

/** What a component that is loaded on demand has beside its call. */
interface Loadable {
  /** Fetches the code now, before the component is drawn. */
  load(): Promise<unknown>;
}

// Only for tables that ask for it. A page that comes with such a table gets it before anything is pressed.
const VirtualizedTable = lazyComponent(() => import("./table-virtualized.tsx"));
if (
  typeof document !== "undefined" &&
  document.querySelector('[data-ui-virtualized="true"][data-slot="table-content"]')
) {
  await (VirtualizedTable as unknown as Loadable).load();
}

/** The table itself, with its name, selection, sorting and keys. */
export const TableContent = (props: TableContentProps): JSX.Element => {
  const context = useContext(TableContext);
  if (context.native) return <NativeContent given={props} />;
  const [local, rest] = splitLive(props, [
    "class",
    "keyboardNavigationBehavior",
    "virtualized",
    "rowHeight",
    "headingHeight",
    "initialSize",
  ]);
  const cls = stateClass(local, () => slotsOf(context)?.content());
  if (local.virtualized) {
    return (
      <VirtualizedTable
        composed={cls}
        keyboardNavigationBehavior={local.keyboardNavigationBehavior ?? "tab"}
        {...rest}
        rowHeight={local.rowHeight}
        headingHeight={local.headingHeight}
        initialSize={local.initialSize}
      />
    );
  }
  return (
    <Table
      class={cls}
      data-slot="table-content"
      keyboardNavigationBehavior={local.keyboardNavigationBehavior ?? "tab"}
      {...rest}
    />
  );
};

/** The head, with one row of columns. */
export const TableHeader = <T extends object = object>(props: TableHeaderProps<T>): JSX.Element => {
  const context = useContext(TableContext);
  if (context.native) return <NativeHeader given={props} />;
  const [local, rest] = splitLive(props as TableHeaderProps, ["class"]);
  const cls = stateClass(local, () => slotsOf(context)?.header());
  return <CdkTableHeader class={cls} data-slot="table-header" {...rest} />;
};

/** One column in the head. */
export const TableColumn = (props: TableColumnProps): JSX.Element => {
  const context = useContext(TableContext);
  if (context.native) return <NativeColumn given={props} />;
  const [local, rest] = splitLive(props, ["class"]);
  const cls = stateClass(local, () => slotsOf(context)?.column());
  return <Column class={cls} data-slot="table-column" {...rest} />;
};

/** The part with the rows. They move to their new places when `items` change. */
export const TableBody = <T extends object = object>(props: TableBodyProps<T>): JSX.Element => {
  const context = useContext(TableContext);
  if (context.native) return <NativeBody given={props} />;
  const [local, rest] = splitLive(props as TableBodyProps, ["class"]);
  const cls = stateClass(local, () => slotsOf(context)?.body());
  // The mark is the same on the server, where nothing says whether `items` will ever change.
  const isMoving = context.isAnimated ?? props.items !== undefined;
  const canMove = isMoving || hasLiveProp(context, ["isAnimated"]);
  return (
    <CdkTableBody
      class={cls}
      data-slot="table-body"
      data-list-motion={isMoving ? "" : undefined}
      beforeRowsChange={canMove ? moveRows('[data-slot="table"]', () => context.isAnimated) : undefined}
      {...rest}
    />
  );
};

/** One row, which can be chosen, pressed, or lead somewhere. */
export const TableRow = <T extends object = object>(props: TableRowProps<T>): JSX.Element => {
  const context = useContext(TableContext);
  if (context.native) return <NativeRow given={props} />;
  const [local, rest] = splitLive(props as TableRowProps, ["class"]);
  const cls = stateClass(local, () => slotsOf(context)?.row());
  return <Row class={cls} data-slot="table-row" {...rest} />;
};

/** One cell in a row. */
export const TableCell = (props: TableCellProps): JSX.Element => {
  const context = useContext(TableContext);
  if (context.native) return <NativeCell given={props} />;
  const [local, rest] = splitLive(props, ["class"]);
  const cls = stateClass(local, () => slotsOf(context)?.cell());
  return <Cell class={cls} data-slot="table-cell" {...rest} />;
};

/** What stands below the table, such as a `Pagination`. */
export const TableFooter = <E extends keyof JSX.IntrinsicElements = "div">(
  props: TableFooterProps<E> & JSX.IntrinsicElements[E],
): JSX.Element => {
  const [local, rest] = splitLive(props as TableFooterDivProps, ["class"]);
  const context = useContext(TableContext);
  return (
    <dom.div
      class={composeSlotClassName(slotsOf(context)?.footer, local.class)}
      data-slot="table-footer"
      {...rest}
    />
  );
};

/** Makes something for each item, such as the cells of a row that has other cells beside them. */
export const TableCollection = Collection;
