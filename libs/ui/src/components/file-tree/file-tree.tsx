// Rivet addition (NOT a HeroUI port: HeroUI v3.2.6 has no file tree). Feature set scoped from public docs of commercial UI kits (a hierarchical file / folder tree on Tree: sizes sm / md / lg, guide lines always / on hover / off, item icons,
// custom expand indicator, single / multiple selection with checkboxes, dynamic collections; classes `.file-tree*`);
// independent implementation, Rivet-authored styles.
// - Root = cdk `Tree`; `size` → `.file-tree--{sm,md,lg}`, `showGuideLines` (true | false | "hover") → `data-guide-lines`
//   ("always" | "none" | "hover"); guide lines are CSS only (a repeating gradient over the indent, `--tree-item-level`).
//   `reduceMotion` → `data-reduce-motion="true"`: no chevron turn / row colour transitions, whatever the OS setting
//   (`prefers-reduced-motion` already turns them off).
// - `Item` = cdk `TreeItem` + `TreeItemContent`: indent, expand button (`Button slot="chevron"`, lucide `ChevronRight`
//   rotated by `[data-expanded]` CSS, or `indicator`), selection checkbox (ui `Checkbox slot="selection"` when selection
//   is on with `selectionBehavior` "toggle"), `icon`, `title`; nested `FileTree.Item`s / a `Collection` go in `children`.
//   `textValue` defaults to `title` when it is a string.
// - Drag and drop: `dragAndDropHooks` (cdk Tree DnD; `useFileTreeDrag` in `use-file-tree-drag.tsx` builds them over a
//   `createTreeData` manager). Draggable rows get a leading drag handle (`Button slot="drag"`, lucide `GripVertical` or
//   `dragIcon`; shown on row hover / focus via CSS; `dragIcon={false}` keeps it visually hidden for keyboard drags);
//   `[data-dragging]` / `[data-drop-target]` styles in CSS.
// - Sections (PRO-LAST 2026-10-29): `Section` = cdk `TreeSection` (`.file-tree__section`, a `role="rowgroup"`; its
//   `FileTree.Item`s are top-level rows of their group), `Header` = cdk `TreeHeader` (`.file-tree__section-header`, the
//   group's `aria-labelledby`); a section without a header needs `aria-label`.
// - Motion (2026-12-24): rows move to their places when a folder opens or folds and when files come or go (`isAnimated`,
//   `@rivetjs/cdk/list-motion`, loaded with the tree's own code), one mark under the pointer for all rows
//   (`@rivetjs/cdk/row-mark`), the icon of a folder fades into the next one (`utils/swap-icons.ts`). Without a script the rows show their
//   own hover background.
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

/* -------------------------------------------------------------------------------------------------
 * FileTree Root
 * -----------------------------------------------------------------------------------------------*/
interface FileTreeRootProps<T extends object = object> extends TreePrimitiveProps<T>, FileTreeVariants {
  /** Vertical guide lines per nesting level: always, only while the tree is hovered / focused, or never. @default true */
  showGuideLines?: boolean | "hover";
  /**
   * Whether rows move to their new places when a folder opens or folds, and when files come or go. `false` also turns off the mark that
   * glides under the pointer.
   * @default true
   */
  isAnimated?: boolean;
  /** Turn off all motion of the tree, `isAnimated` and the transitions (chevron turn, row colours), regardless of `prefers-reduced-motion`. @default false */
  reduceMotion?: boolean;
}

function FileTreeRoot<T extends object>(props: FileTreeRootProps<T>): JSX.Element {
  const [local, rest] = splitLive(props, ["class", "size", "showGuideLines", "reduceMotion", "isAnimated"]);
  const size = local.size ?? "md";
  const guides = local.showGuideLines === "hover" ? "hover" : local.showGuideLines === false ? "none" : "always";
  const cls = composeTwRenderProps(local.class as never, fileTreeVariants({ size }).base()) as string | ((values: TreeRenderProps) => string);
  const isAnimated = (): boolean => local.isAnimated !== false && !local.reduceMotion;
  const isMoving = isAnimated();
  const motion = {
    "data-list-motion": isMoving ? "" : undefined,
    beforeRowsChange: isMoving || hasLiveProp(local, ["isAnimated", "reduceMotion"]) ? moveRows(undefined, isAnimated) : undefined,
    rowMark: isMoving
      ? (tree: HTMLElement) => {
          const mark = attachRowMark(tree, { rows: '[role="row"][data-key]' });
          const icons = swapIcons(tree, ".file-tree__icon", isAnimated);
          return {
            destroy() {
              mark.destroy();
              icons.destroy();
            },
          };
        }
      : undefined,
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

/* -------------------------------------------------------------------------------------------------
 * FileTree Item
 * -----------------------------------------------------------------------------------------------*/
type FileTreeItemProps<T extends object = object> = Omit<TreeItemPrimitiveProps<T>, "textValue" | "children"> & {
  /** Row label. */
  title?: Content;
  /** Typeahead / accessible text. @default `title` when it is a string */
  textValue?: string;
  /** Leading icon (e.g. lucide `Folder` / `File`); a function gets the row's render props (accessors). */
  icon?: Content | ((values: TreeItemContentRenderProps) => Content);
  /** Expand button content in place of the rotating chevron; a function gets the row's render props. */
  indicator?: Content | ((values: TreeItemContentRenderProps) => Content);
  /** Drag handle content while the tree allows dragging (`dragAndDropHooks`); `false` hides it visually (keyboard drags
   * still start from it). @default lucide `GripVertical` */
  dragIcon?: Content | false;
  /** Nested `FileTree.Item`s or a `Collection` of them. */
  children?: Content;
};

function FileTreeItem<T extends object>(props: FileTreeItemProps<T>): JSX.Element {
  const [local, rest] = splitLive(props, ["class", "title", "textValue", "icon", "indicator", "dragIcon", "children"]);
  const title = local.title;
  const icon = local.icon;
  const indicator = local.indicator;
  const dragIcon = local.dragIcon;
  const textValue = local.textValue ?? (typeof title === "string" ? title : "");
  const cls = composeTwRenderProps(local.class as never, SLOTS.item()) as string;
  return (
    <TreeItemPrimitive data-slot="file-tree-item" {...(rest as object)} textValue={textValue} class={cls as never}>
      <TreeItemContent>
        {(values: TreeItemContentRenderProps) => (
          <div class={SLOTS.content()} data-slot="file-tree-item-content">
            {values.allowsDragging() ? (
              <ButtonPrimitive slot="drag" class={SLOTS.dragHandle()} data-slot="file-tree-drag-handle" data-hidden={dragIcon === false ? "true" : undefined}>
                {dragIcon == null || dragIcon === false ? <Icon icon={GripVertical} size={14} /> : dragIcon}
              </ButtonPrimitive>
            ) : null}
            <span class={SLOTS.indent()} aria-hidden="true" data-slot="file-tree-indent" />
            {values.hasChildItems() ? (
              <ButtonPrimitive slot="chevron" class={SLOTS.indicator()} data-slot="file-tree-indicator">
                {indicator == null ? (
                  <Icon icon={ChevronRight} size={14} class={SLOTS.indicatorIcon()} />
                ) : typeof indicator === "function" ? (
                  (indicator as (values: TreeItemContentRenderProps) => Content)(values)
                ) : (
                  indicator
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
                {typeof icon === "function" ? (icon as (values: TreeItemContentRenderProps) => Content)(values) : icon}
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

/* -------------------------------------------------------------------------------------------------
 * FileTree Section / Header
 * -----------------------------------------------------------------------------------------------*/
type FileTreeSectionProps<T extends object = object> = TreeSectionPrimitiveProps<T> & { class?: string };

/** Groups rows under an optional `FileTree.Header` (cdk `TreeSection`, `role="rowgroup"`). */
function FileTreeSection<T extends object>(props: FileTreeSectionProps<T>): JSX.Element {
  const [local, rest] = splitLive(props, ["class"]);
  return <TreeSectionPrimitive data-slot="file-tree-section" {...(rest as object)} class={SLOTS.section({ class: local.class })} />;
}

type FileTreeHeaderProps = TreeHeaderPrimitiveProps & { class?: string };

/** Section heading (cdk `TreeHeader`): labels its section's row group. */
function FileTreeHeader(props: FileTreeHeaderProps): JSX.Element {
  const [local, rest] = splitLive(props, ["class"]);
  return (
    <TreeHeaderPrimitive data-slot="file-tree-section-header" {...(rest as object)} class={SLOTS.sectionHeader({ class: local.class })} />
  ) as JSX.Element;
}

export { FileTreeRoot, FileTreeItem, FileTreeSection, FileTreeHeader };
export type { FileTreeRootProps, FileTreeItemProps, FileTreeSectionProps, FileTreeHeaderProps };
