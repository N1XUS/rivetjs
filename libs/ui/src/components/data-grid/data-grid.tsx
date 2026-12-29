import { DataGrid as DataGridPrimitive } from "@rivetjs/cdk/data-grid";
import type { DataGridProps as DataGridPrimitiveProps } from "@rivetjs/cdk/data-grid";
import { Icon } from "@rivetjs/kit/icon";
import type { JSX } from "@rivetjs/runtime/jsx-runtime";
import { ChevronRight, ChevronUp, GripVertical } from "lucide";

import { BoxMark } from "../checkbox/check-mark.tsx";
import type { DataGridVariants } from "../../../styles/src/components/data-grid/index.ts";
import { dataGridVariants } from "../../../styles/src/components/data-grid/index.ts";
import { hasLiveProp } from "../../utils/live.tsx";
import { moveRows } from "../../utils/list-motion.ts";
import { Spinner } from "../spinner/index.ts";

/** Our class and the one of the app together. */
const cx = (a: string, b: string | undefined) => (b ? `${a} ${b}` : a);
const SLOTS: Record<string, ReturnType<typeof dataGridVariants>> = {};
/** The classes of all parts for one look, made once. */
const slotsFor = (variant: DataGridVariant) => (SLOTS[variant] ??= dataGridVariants({ variant }));

/** How the grid looks: a card on a ground, or flat rows. */
type DataGridVariant = NonNullable<DataGridVariants["variant"]>;

/** Props of the grid, those of the cdk `DataGrid` with a look and motion of ours. */
interface DataGridProps<T> extends DataGridPrimitiveProps<T> {
  /**
   * How the grid looks: `"primary"` a card on a second ground, `"secondary"` flat rows. Read once.
   *
   * @default "primary"
   */
  variant?: DataGridVariant | undefined;
  /**
   * Lets rows glide to their new places after a sort, an unfold or a delete. `false`: they jump. Rows
   * somebody dropped, another page and new data are at their places at once anyway.
   *
   * @default true
   */
  isAnimated?: boolean | undefined;
}

/**
 * Rows and columns from your data, with keys, selection, sorting, resizing, pinned columns, tree rows and
 * pages.
 */
function DataGrid<T>(props: DataGridProps<T>): JSX.Element {
  // Plain strings: a prop that reads `slots` would become live and hold functions, which a resumed page cannot get.
  const slots = slotsFor(props.variant ?? "primary");
  const rootClass = cx(slots.base(), props.class);
  const scrollClass = cx(slots.scrollContainer(), props.scrollContainerClass);
  const contentClass = cx(slots.content(), props.contentClass);
  const headerClass = cx(slots.header(), props.headerClass);
  const columnClass = cx(slots.column(), props.columnClass);
  const bodyClass = cx(slots.body(), props.bodyClass);
  const rowClass = cx(slots.row(), props.rowClass);
  const cellClass = cx(slots.cell(), props.cellClass);
  const footerClass = cx(slots.footer(), props.footerClass);
  const checkboxClass = cx(slots.checkbox(), props.checkboxClass);
  const resizerClass = cx(slots.columnResizer(), props.resizerClass);
  const expandClass = cx(slots.expandButton(), props.expandButtonClass);
  const dragClass = cx(slots.dragHandle(), props.dragHandleClass);
  const emptyClass = cx(slots.empty(), props.emptyClass);
  const loadMoreClass = cx(slots.loadMore(), props.loadMoreClass);
  const dropClass = cx(slots.dropIndicator(), props.dropIndicatorClass);
  const loadMoreContentClass = slots.loadMoreContent();
  const loadMore = props.onLoadMore
    ? (props.loadMoreContent ?? (
        <div class={loadMoreContentClass}>
          <Spinner size="sm" />
        </div>
      ))
    : undefined;
  const renderCheckbox = props.renderCheckbox;
  const renderSortIndicator = props.renderSortIndicator;
  const renderExpandIcon = props.renderExpandIcon;
  const renderDragHandle = props.renderDragHandle;
  // The mark is the same on the server, where nothing says whether `data` will ever change.
  const isMoving = props.isAnimated !== false;
  return (
    <DataGridPrimitive<T>
      {...props}
      data-slot="data-grid"
      data-list-motion={isMoving ? "" : undefined}
      beforeRowsChange={
        isMoving || hasLiveProp(props, ["isAnimated"])
          ? moveRows('[data-slot="data-grid"]', () => props.isAnimated)
          : undefined
      }
      class={rootClass}
      scrollContainerClass={scrollClass}
      contentClass={contentClass}
      headerClass={headerClass}
      columnClass={columnClass}
      bodyClass={bodyClass}
      rowClass={rowClass}
      cellClass={cellClass}
      footerClass={footerClass}
      checkboxClass={checkboxClass}
      resizerClass={resizerClass}
      expandButtonClass={expandClass}
      dragHandleClass={dragClass}
      emptyClass={emptyClass}
      loadMoreClass={loadMoreClass}
      dropIndicatorClass={dropClass}
      loadMoreContent={loadMore}
      renderCheckbox={
        renderCheckbox ??
        ((state) => (
          <span class="checkbox__control" data-slot="checkbox-control">
            <span aria-hidden="true" class="checkbox__indicator" data-slot="checkbox-indicator">
              <BoxMark isSelected={state.isSelected} isIndeterminate={state.isIndeterminate} />
            </span>
          </span>
        ))
      }
      renderSortIndicator={
        renderSortIndicator ??
        ((direction) => (
          <span
            aria-hidden="true"
            class="table__sortable-column-indicator data-grid__sort-indicator"
            data-direction={direction()}
          >
            <Icon aria-hidden="true" icon={ChevronUp} />
          </span>
        ))
      }
      renderExpandIcon={renderExpandIcon ?? (() => <Icon aria-hidden="true" icon={ChevronRight} />)}
      renderDragHandle={renderDragHandle ?? (() => <Icon aria-hidden="true" icon={GripVertical} />)}
    />
  );
}

export { DataGrid };
export type { DataGridProps };
