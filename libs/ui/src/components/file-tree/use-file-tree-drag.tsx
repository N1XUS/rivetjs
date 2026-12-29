import type { Key } from "@rivetjs/cdk/collections";
import type { TreeData, TreeNode } from "@rivetjs/cdk/data";
import { DropIndicator, useDragAndDrop } from "@rivetjs/cdk/dnd";
import type {
  DragAndDropHooks,
  DragAndDropOptions,
  DragItem,
  DropTarget,
  ItemDropTarget,
} from "@rivetjs/cdk/dnd";

import { fileTreeVariants } from "../../../styles/src/components/file-tree/index.ts";

/** What `useFileTreeDrag` needs: the files as data, and what to do when some of them moved. */
interface UseFileTreeDragOptions<T extends object> extends Omit<
  DragAndDropOptions<TreeNode<T>>,
  "getItems" | "onMove" | "onReorder"
> {
  /** The files that the `FileTree` shows, made with `createTreeData`. Dragging moves them in it. */
  tree: TreeData<T>;
  /** What other programs and lists get when rows are dropped on them. @default each key as `text/plain` */
  getItems?: ((keys: Set<Key>, items: TreeNode<T>[]) => DragItem[]) | undefined;
  /** Called when the rows stand at their new place already: the moment to save it. */
  onMove?: ((keys: Set<Key>, target: ItemDropTarget) => void) | undefined;
  /** Whether rows can be dropped into this one. @default it has a `children` array */
  isFolder?: ((node: TreeNode<T>) => boolean) | undefined;
}

/** What `useFileTreeDrag` returns, for the props of the tree. */
interface UseFileTreeDragResult<T extends object> {
  /** Give it to `<FileTree dragAndDropHooks>`, which makes its rows draggable. */
  dragAndDropHooks: DragAndDropHooks<TreeNode<T>>;
}

/** Lets people move files and folders by dragging: between two rows or into a folder, never into itself. */
function useFileTreeDrag<T extends object>(options: UseFileTreeDragOptions<T>): UseFileTreeDragResult<T> {
  const { tree, getItems, onMove, isFolder, ...rest } = options;
  /** Whether rows can be dropped into the one with this key. */
  const isFolderKey = (key: Key) => {
    const node = tree.getItem(key);
    return !!node && (isFolder ? isFolder(node) : Array.isArray(node.children));
  };
  /** Whether `target` is the row `key` itself, or stands somewhere inside of it. */
  const contains = (key: Key, target: Key) => {
    for (let k: Key | null | undefined = target; k != null; k = tree.getItem(k)?.parentKey)
      if (String(k) === String(key)) return true;
    return false;
  };
  const indicatorClass = fileTreeVariants().dropIndicator();
  return useDragAndDrop<TreeNode<T>>({
    renderDropIndicator: (target: DropTarget) => <DropIndicator target={target} class={indicatorClass} />,
    shouldAcceptItemDrop: (target) => isFolderKey(target.key),
    ...rest,
    getItems: getItems ?? ((keys) => [...keys].map((key) => ({ "text/plain": String(key) }))),
    onMove(e) {
      const target = e.target;
      const keys = [...e.keys].filter((key) => !contains(key, target.key));
      if (!keys.length) return;
      if (target.dropPosition === "before") tree.moveBefore(target.key, keys);
      else if (target.dropPosition === "after") tree.moveAfter(target.key, keys);
      else {
        const index = tree.getItem(target.key)?.children?.length ?? 0;
        keys.forEach((key, i) => tree.move(key, target.key, index + i));
      }
      onMove?.(new Set(keys), target);
    },
  });
}

export { useFileTreeDrag };
export type { UseFileTreeDragOptions, UseFileTreeDragResult };
