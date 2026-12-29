// Ported from HeroUI v3.2.6 packages/react/src/components/table/table.tsx (Apache-2.0, © 2025 NextUI Inc.; modified).
import { createContext } from "@rivetjs/reactivity";

import { tableVariants } from "../../../styles/src/components/table/index.ts";
import type { TableVariants } from "../../../styles/src/components/table/index.ts";

/** What the root shares with its parts. Empty for parts that stand outside of a `Table`. */
export interface TableContextValue {
  /** Set inside of a `Table`: parts outside of one take only the classes of the app. */
  inTable?: boolean;
  /** The look of the root, `undefined` for the default one. */
  variant?: TableVariants["variant"];
  /** Whether rows move to their new places. `undefined` leaves it to the body: they do when they come from `items`. */
  isAnimated?: boolean;
  /** Set for a table without any script, whose parts are plain `table`, `tr`, `td`. */
  native?: NativeTable;
}

/** Counts through a table without script while it is drawn, as a cell has to know whether its column names the row. */
export interface NativeTable {
  /** The columns whose cells name their row, by number. */
  headers: number[];
  /** The number of the next column. */
  column: number;
  /** The number of the column that the next cell of this row stands in. */
  cell: number;
}

/** Connects the root with its parts. */
export const TableContext = createContext<TableContextValue>({});

/** The functions that give the class of each part. */
type TableSlots = ReturnType<typeof tableVariants>;

const SLOTS: Record<string, TableSlots> = {};

/** The classes for a look, worked out once. Only the class of the root is another one in another look. */
export const slotsFor = (variant: TableVariants["variant"]): TableSlots =>
  (SLOTS[variant ?? "default"] ??= tableVariants({ variant }));

/** The classes for a part, `undefined` outside of a `Table`. */
export const slotsOf = (context: TableContextValue): TableSlots | undefined =>
  context.inTable ? slotsFor(context.variant) : undefined;
