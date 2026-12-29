import { Button as ButtonPrimitive } from "@rivetjs/cdk/button";
import { attachRowMark } from "@rivetjs/cdk/row-mark";
import {
  Tree as TreePrimitive,
  TreeHeader as TreeHeaderPrimitive,
  TreeItem as TreeItemPrimitive,
  TreeItemContent,
  TreeSection as TreeSectionPrimitive,
} from "@rivetjs/cdk/tree";
import type {
  TreeHeaderProps as TreeHeaderPrimitiveProps,
  TreeItemContentRenderProps,
  TreeItemProps as TreeItemPrimitiveProps,
  TreeProps as TreePrimitiveProps,
  TreeRenderProps,
  TreeSectionProps as TreeSectionPrimitiveProps,
} from "@rivetjs/cdk/tree";
import { Icon } from "@rivetjs/kit/icon";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";
import { ChevronRight, GripVertical } from "lucide";

import type { FileTreeVariants } from "../../../styles/src/components/file-tree/index.ts";
import { fileTreeVariants } from "../../../styles/src/components/file-tree/index.ts";
import { composeTwRenderProps } from "../../utils/compose.tsx";
import { moveRows } from "../../utils/list-motion.ts";
import { hasLiveProp, splitLive } from "../../utils/live.tsx";
import { swapIcons } from "../../utils/swap-icons.ts";
import { CheckboxRoot } from "../checkbox/checkbox.tsx";

const SLOTS = fileTreeVariants();

/** Props of the whole tree: its files, what is open and chosen, how large the rows are and what moves. */
interface FileTreeRootProps<T extends object = object> extends TreePrimitiveProps<T>, FileTreeVariants {
  /**
   * The thin lines that show which rows belong to a folder. `"hover"`: only while the pointer or the focus is
   * in the tree.
   * @default true
   */
  showGuideLines?: boolean | "hover";
  /**
   * Whether rows move to their new places when a folder opens or folds, and when files come or go. `false`
   * also turns off the mark that glides under the pointer.
   * @default true
   */
  isAnimated?: boolean;
  /**
   * Turns off all motion of the tree, also the arrow that turns and the colours of the rows, whatever the
   * system of the user says.
   * @default false
   */
  reduceMotion?: boolean;
}

/** The value of `data-guide-lines`, which the stylesheet draws the lines from. */
function guideLinesOf(show: FileTreeRootProps["showGuideLines"]): "always" | "hover" | "none" {
  if (show === "hover") return "hover";
  return show === false ? "none" : "always";
}

/** The mark that glides under the pointer, and folder icons that fade into the next one. */
function attachRowMotion(tree: HTMLElement, isAnimated: () => boolean) {
  const mark = attachRowMark(tree, { rows: '[role="row"][data-key]' });
  const icons = swapIcons(tree, ".file-tree__icon", isAnimated);
  return {
    /** Takes the mark out of the tree and lets go of all listeners. */
    destroy() {
      mark.destroy();
      icons.destroy();
    },
  };
}

/** A tree of files and folders, which people unfold, walk through with the arrow keys and choose from. */
function FileTreeRoot<T extends object>(props: FileTreeRootProps<T>): JSX.Element {
  const [local, rest] = splitLive(props, ["class", "size", "showGuideLines", "reduceMotion", "isAnimated"]);
  const size = local.size ?? "md";
  const guides = guideLinesOf(local.showGuideLines);
  const cls = composeTwRenderProps(local.class as never, fileTreeVariants({ size }).base()) as
    string | ((values: TreeRenderProps) => string);
  /** Whether rows and icons move now. Asked at each change, so a live prop counts at once. */
  const isAnimated = (): boolean => local.isAnimated !== false && !local.reduceMotion;
  const isMoving = isAnimated();
  const motion = {
    "data-list-motion": isMoving ? "" : undefined,
    beforeRowsChange:
      isMoving || hasLiveProp(local, ["isAnimated", "reduceMotion"])
        ? moveRows(undefined, isAnimated)
        : undefined,
    rowMark: isMoving ? (tree: HTMLElement) => attachRowMotion(tree, isAnimated) : undefined,
  };
  return (
    <TreePrimitive
      data-slot="file-tree"
      data-size={size}
      data-guide-lines={guides}
      data-reduce-motion={local.reduceMotion ? "true" : undefined}
      {...motion}
      {...(rest as object)}
      class={cls as never}
    />
  );
}

/** Something of the app for one place in a row, or a function that gets the state of the row and returns it. */
type RowContent = Content | ((values: TreeItemContentRenderProps) => Content);

/** What the app gave for one place in a row, with its function called for this row. */
const contentOf = (given: RowContent, values: TreeItemContentRenderProps): Content =>
  typeof given === "function"
    ? (given as (values: TreeItemContentRenderProps) => Content)(values)
    : (given as Content);

/** Props of one row: its name and icon, and the rows inside when it is a folder. */
type FileTreeItemProps<T extends object = object> = Omit<
  TreeItemPrimitiveProps<T>,
  "textValue" | "children"
> & {
  /** What is written in the row, as a rule the name of the file. */
  title?: Content;
  /**
   * The name as plain text, for screen readers and for finding the row by typing.
   * @default `title` when it is a string
   */
  textValue?: string;
  /** The icon before the name. A function gets the state of the row, for another icon while it is open. */
  icon?: RowContent;
  /** What stands on the button that unfolds the row. A function gets its state. @default an arrow that turns */
  indicator?: RowContent;
  /**
   * What stands on the handle that a row is dragged by, while the tree allows dragging. `false` hides the
   * handle from sight, and the keyboard still starts a drag from it.
   * @default six dots
   */
  dragIcon?: Content | false;
  /** The rows inside of this folder: `FileTree.Item`s or a `Collection` of them. */
  children?: Content;
};

/** One row, a file or a folder. With rows as children it is a folder that can be unfolded. */
function FileTreeItem<T extends object>(props: FileTreeItemProps<T>): JSX.Element {
  const [local, rest] = splitLive(props, [
    "class",
    "title",
    "textValue",
    "icon",
    "indicator",
    "dragIcon",
    "children",
  ]);
  const title = local.title;
  const icon = local.icon;
  const indicator = local.indicator;
  const dragIcon = local.dragIcon;
  const textValue = local.textValue ?? (typeof title === "string" ? title : "");
  const cls = composeTwRenderProps(local.class as never, SLOTS.item()) as string;
  return (
    <TreeItemPrimitive
      data-slot="file-tree-item"
      {...(rest as object)}
      textValue={textValue}
      class={cls as never}
    >
      <TreeItemContent>
        {(values: TreeItemContentRenderProps) => (
          <div class={SLOTS.content()} data-slot="file-tree-item-content">
            {values.allowsDragging() ? (
              <ButtonPrimitive
                slot="drag"
                class={SLOTS.dragHandle()}
                data-slot="file-tree-drag-handle"
                data-hidden={dragIcon === false ? "true" : undefined}
              >
                {dragIcon == null || dragIcon === false ? <Icon icon={GripVertical} size={14} /> : dragIcon}
              </ButtonPrimitive>
            ) : null}
            <span class={SLOTS.indent()} aria-hidden="true" data-slot="file-tree-indent" />
            {values.hasChildItems() ? (
              <ButtonPrimitive slot="chevron" class={SLOTS.indicator()} data-slot="file-tree-indicator">
                {indicator == null ? (
                  <Icon icon={ChevronRight} size={14} class={SLOTS.indicatorIcon()} />
                ) : (
                  contentOf(indicator, values)
                )}
              </ButtonPrimitive>
            ) : (
              <span class={SLOTS.indicator()} aria-hidden="true" data-slot="file-tree-indicator-spacer" />
            )}
            {values.selectionMode() !== "none" && values.selectionBehavior() === "toggle" ? (
              <span class={SLOTS.selectionCell()} data-slot="file-tree-selection-cell">
                <CheckboxRoot slot="selection" />
              </span>
            ) : null}
            {icon == null ? null : (
              <span class={SLOTS.icon()} data-slot="file-tree-icon">
                {contentOf(icon, values)}
              </span>
            )}
            <span class={SLOTS.title()} data-slot="file-tree-title">
              {title}
            </span>
          </div>
        )}
      </TreeItemContent>
      {local.children}
    </TreeItemPrimitive>
  );
}

/** Props of rows that belong together. Without a `FileTree.Header` give them a name in `aria-label`. */
type FileTreeSectionProps<T extends object = object> = TreeSectionPrimitiveProps<T> & {
  /** Added to our classes, and wins over them. */
  class?: string;
};

/** Rows that belong together, with an optional `FileTree.Header` above them. */
function FileTreeSection<T extends object>(props: FileTreeSectionProps<T>): JSX.Element {
  const [local, rest] = splitLive(props, ["class"]);
  return (
    <TreeSectionPrimitive
      data-slot="file-tree-section"
      {...(rest as object)}
      class={SLOTS.section({ class: local.class })}
    />
  );
}

/** Props of the heading above the rows of a section. */
type FileTreeHeaderProps = TreeHeaderPrimitiveProps & {
  /** Added to our classes, and wins over them. */
  class?: string;
};

/** The heading of a section, which also names its rows for screen readers. */
function FileTreeHeader(props: FileTreeHeaderProps): JSX.Element {
  const [local, rest] = splitLive(props, ["class"]);
  return (
    <TreeHeaderPrimitive
      data-slot="file-tree-section-header"
      {...(rest as object)}
      class={SLOTS.sectionHeader({ class: local.class })}
    />
  ) as JSX.Element;
}

export { FileTreeRoot, FileTreeItem, FileTreeSection, FileTreeHeader };
export type { FileTreeRootProps, FileTreeItemProps, FileTreeSectionProps, FileTreeHeaderProps };
