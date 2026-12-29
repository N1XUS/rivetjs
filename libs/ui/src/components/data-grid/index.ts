import { DataGrid } from "./data-grid.tsx";
import type { DataGridProps } from "./data-grid.tsx";

export { DataGrid };

export type { DataGridProps };

// Types of the cdk that columns and callbacks are written with.
export type {
  DataGridCheckboxState,
  DataGridColumn,
  DataGridHeaderInfo,
  DataGridReorderEvent,
  DataGridRow,
  DataGridStrings,
  Key as DataGridKey,
  Selection as DataGridSelection,
  SortDescriptor as DataGridSortDescriptor,
  SortDirection as DataGridSortDirection,
} from "@rivetjs/cdk/data-grid";

export { dataGridVariants } from "../../../styles/src/components/data-grid/index.ts";

export type { DataGridVariants } from "../../../styles/src/components/data-grid/index.ts";
