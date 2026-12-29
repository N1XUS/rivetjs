// Ported from HeroUI v3.2.6 packages/react/src/components/table/table.tsx (Apache-2.0, © 2025 NextUI Inc.; modified).
// The table without any script: plain `table`, `tr`, `td` with the classes and `data-slot`s of the scripted one.
import { SelectableCollectionContext } from "@rivetjs/cdk/autocomplete-contexts";
import { CollectionRendererContext, DefaultCollectionRenderer } from "@rivetjs/cdk/collections/components";
import { isHiddenPart } from "@rivetjs/cdk/collections/hidden";
import { TableContext as CdkTableContext } from "@rivetjs/cdk/table";
import { useContext } from "@rivetjs/reactivity";
import { Provider } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";
import { renderSlot } from "@rivetjs/runtime/slot";

import type { TableVariants } from "../../../styles/src/components/table/index.ts";
import { cx } from "../../../styles/src/utils/tv.ts";
import { nativeAttrs, nativeProps } from "../../utils/native.ts";
import { slotsFor, slotsOf, TableContext } from "./context.ts";
import type { NativeTable } from "./context.ts";
import type { TableColumnDef } from "./props.ts";

// @rivet-class-resolvers slotsFor slotsOf

/** What the parts here take of the props of an app. The build has proved that there is nothing else but `data-*` and `aria-*`. */
interface Given {
  /** What stands in the part, as the app wrote it. */
  children?: Content;
  /** Added to our classes, and wins over them. */
  class?: string;
  /** The id of the app. Without one there is none, as nothing refers to it. */
  id?: string;
  /** How many columns a cell goes over. */
  colSpan?: number;
  /** Lets the cells of a column name their row. */
  isRowHeader?: boolean;
}

/** What the root takes on top of that. */
interface GivenToRoot extends Given {
  /** The look of the table, `undefined` for the default one. */
  variant?: TableVariants["variant"];
  /** The columns of a table that is made of data. */
  columns?: TableColumnDef[];
  /** The rows of a table that is made of data. */
  items?: object[];
  /** What stands below the rows. */
  footer?: Content;
}

/** The props that a root without script may have, apart from `data-*` and `aria-*`. */
const ROOT_PROPS = new Set([
  "children",
  "class",
  "variant",
  "columns",
  "items",
  "footer",
  "id",
  "isAnimated",
]);

/** Whether something above gives the cdk Table props or a behaviour. */
const isInUse = (value: unknown): boolean =>
  value != null && (typeof value !== "object" || Object.keys(value).length > 0);

/** Whether the data can be drawn once and for all: arrays, and no column that sorts. */
const isStillData = ({ columns, items }: Record<string, unknown>): boolean => {
  if (items !== undefined && !Array.isArray(items)) return false;
  if (columns === undefined) return true;
  return Array.isArray(columns) && !columns.some((column: TableColumnDef) => column.allowsSorting);
};

/**
 * Decides whether this table needs no script. The build has to have proved the place it is written in, and the props and everything
 * above have to agree. The answer is the same on the server and in the browser.
 */
export const isNativeTable = (props: object): boolean => {
  if (!nativeProps(props, ROOT_PROPS) || !isStillData(props as Record<string, unknown>)) return false;
  if (isHiddenPart()) return false;
  if (isInUse(useContext(CdkTableContext)) || isInUse(useContext(SelectableCollectionContext))) return false;
  return useContext(CollectionRendererContext) === DefaultCollectionRenderer;
};

/** Props of a part without script. */
interface NativePartProps {
  /** Everything the app gave to the part. */
  given: object;
  /** What stands inside, when the table is made of data. */
  children?: Content;
}

/** For parts that no app has written: there is nothing to take over. */
const NOTHING = {};

/** What stands in a part, from the data or from the app. */
const childrenOf = (props: NativePartProps): Content => props.children ?? (props.given as Given).children;

/** Name and description of a table that a root makes itself: they belong to the `table`, not to the `div` around it. */
const NAME_KEYS = ["aria-label", "aria-labelledby", "aria-describedby"];

/** Takes the name and the description out of the attributes of the root. */
const takeName = (attrs: Record<string, unknown>): Record<string, unknown> => {
  const name: Record<string, unknown> = {};
  for (const key of NAME_KEYS) {
    if (!(key in attrs)) continue;
    name[key] = attrs[key];
    delete attrs[key];
  }
  return name;
};

/** The block around the table, with the counters that its cells need. */
export const NativeRoot = (props: NativePartProps): JSX.Element => {
  const given = props.given as GivenToRoot;
  const attrs = nativeAttrs(given);
  const isAuto =
    given.columns !== undefined ||
    attrs["aria-label"] !== undefined ||
    attrs["aria-labelledby"] !== undefined;
  const name = isAuto ? takeName(attrs) : NOTHING;
  const native: NativeTable = { headers: [], column: 0, cell: 0 };
  /** A function, as JSX makes its elements at once and they have to be made inside the provider. */
  const content = () => (
    <div
      {...attrs}
      id={given.id}
      class={slotsFor(given.variant).base({ class: given.class })}
      data-slot="table"
    >
      {isAuto ? <NativeAuto given={given} name={name} /> : given.children}
    </div>
  );
  return (
    <Provider token={TableContext} value={{ inTable: true, variant: given.variant, native }}>
      {content()}
    </Provider>
  );
};

/** Props of what a root makes itself. */
interface NativeAutoProps {
  /** Everything the app gave to the root. */
  given: GivenToRoot;
  /** Name and description, for the `table`. */
  name: object;
}

/** What a root with a name or with data makes itself: the box that scrolls, the table in it, the footer. */
const NativeAuto = (props: NativeAutoProps): JSX.Element => {
  const { given, name } = props;
  const slots = slotsFor(given.variant);
  return (
    <>
      <div class={slots.scrollContainer()} data-slot="table-scroll-container">
        <NativeContent given={name}>
          {given.columns === undefined ? (
            given.children
          ) : (
            <NativeData columns={given.columns} items={given.items ?? []} />
          )}
        </NativeContent>
      </div>
      {given.footer !== undefined && (
        <div class={slots.footer()} data-slot="table-footer">
          {given.footer}
        </div>
      )}
    </>
  );
};

/** Props of head and body that are made of data. */
interface NativeDataProps {
  /** The columns, for the head and for the cells. */
  columns: TableColumnDef[];
  /** The rows, one for each item. */
  items: object[];
}

/** Head and body made of data, with a cell for each column in each row. */
const NativeData = (props: NativeDataProps): JSX.Element => {
  const { columns, items } = props;
  return (
    <>
      <NativeHeader given={NOTHING}>
        {columns.map((column) => (
          <NativeColumn given={{ isRowHeader: column.isRowHeader }}>{column.name}</NativeColumn>
        ))}
      </NativeHeader>
      <NativeBody given={NOTHING}>
        {items.map((item) => (
          <NativeRow given={NOTHING}>
            {columns.map((column) => (
              <NativeCell given={NOTHING}>
                {(item as Record<PropertyKey, unknown>)[column.id] as Content}
              </NativeCell>
            ))}
          </NativeRow>
        ))}
      </NativeBody>
    </>
  );
};

/** The `table`. It has no id of its own making: a component around it that starts later would write another one. */
export const NativeContent = (props: NativePartProps): JSX.Element => {
  const given = props.given as Given;
  const context = useContext(TableContext);
  return (
    <table
      {...nativeAttrs(given)}
      id={given.id}
      class={cx(slotsOf(context)?.content(), given.class)}
      data-slot="table-content"
    >
      {childrenOf(props)}
    </table>
  );
};

/** The head with its one row. The columns are made first: they count themselves, and the cells of the body need that. */
export const NativeHeader = (props: NativePartProps): JSX.Element => {
  const given = props.given as Given;
  const context = useContext(TableContext);
  const columns = renderSlot(childrenOf(props));
  return (
    <thead
      {...nativeAttrs(given)}
      class={cx(slotsOf(context)?.header(), given.class)}
      data-slot="table-header"
    >
      <tr>{columns}</tr>
    </thead>
  );
};

/** One column in the head, which notes down whether its cells name their rows. */
export const NativeColumn = (props: NativePartProps): JSX.Element => {
  const given = props.given as Given;
  const context = useContext(TableContext);
  const native = context.native!;
  if (given.isRowHeader) native.headers.push(native.column);
  native.column++;
  return (
    <th
      {...nativeAttrs(given)}
      scope="col"
      class={cx(slotsOf(context)?.column(), given.class)}
      data-slot="table-column"
    >
      {childrenOf(props)}
    </th>
  );
};

/** The part with the rows. */
export const NativeBody = (props: NativePartProps): JSX.Element => {
  const given = props.given as Given;
  const context = useContext(TableContext);
  return (
    <tbody {...nativeAttrs(given)} class={cx(slotsOf(context)?.body(), given.class)} data-slot="table-body">
      {childrenOf(props)}
    </tbody>
  );
};

/** One row. Its cells are made first, and count from 0 again. */
export const NativeRow = (props: NativePartProps): JSX.Element => {
  const given = props.given as Given;
  const context = useContext(TableContext);
  context.native!.cell = 0;
  const cells = renderSlot(childrenOf(props));
  return (
    <tr {...nativeAttrs(given)} class={cx(slotsOf(context)?.row(), given.class)} data-slot="table-row">
      {cells}
    </tr>
  );
};

/** One cell: a `th` when its column names the row, otherwise a `td`. */
export const NativeCell = (props: NativePartProps): JSX.Element => {
  const given = props.given as Given;
  const context = useContext(TableContext);
  const native = context.native!;
  const column = native.cell;
  const span = given.colSpan;
  native.cell += span && span > 1 ? span : 1;
  const cls = cx(slotsOf(context)?.cell(), given.class);
  return native.headers.includes(column) ? (
    <th {...nativeAttrs(given)} scope="row" colSpan={span} class={cls} data-slot="table-cell">
      {childrenOf(props)}
    </th>
  ) : (
    <td {...nativeAttrs(given)} colSpan={span} class={cls} data-slot="table-cell">
      {childrenOf(props)}
    </td>
  );
};
