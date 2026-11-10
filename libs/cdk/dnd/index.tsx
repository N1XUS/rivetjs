// Ported from react-aria-components (src/useDragAndDrop.tsx, src/DragAndDrop.tsx: useDragAndDrop, DropIndicator,
// DropIndicatorContext, DragAndDropContext, useRenderDropIndicator, useDndPersistedKeys) and the react-aria /
// react-stately dnd hooks it hands out, Apache-2.0, © Adobe.
//
// `@rivetjs/cdk/dnd`: drag and drop for collections. `useDragAndDrop(options)` returns `dragAndDropHooks` for a
// collection component (`Tree` today; RAC: ListBox / GridList / Table too).
// Rivet:
// - Hooks are factories called once in a component body; their results are accessors / DOM event handlers (see each
//   module's header). `useDroppableCollection` / `useDroppableItem` / `useDropIndicator` take an optional message
//   formatter (default: the nearest locale's).
// - `renderDragPreview` renders imperatively at `dragstart` (`./drag-preview.tsx`); `renderDropIndicator` returns a
//   DOM value (`<DropIndicator target={target} />`).
// - Drop indicators render only while a keyboard / screen reader drag session runs or while they are the pointer drop
//   target (RAC): the server and the first browser render have none.
// - Everything here is browser state (drag sessions, drop targets): nothing is serialized; a resumed collection
//   registers as a keyboard drop target when it first runs in the browser (its first interaction).
// - What a collection imports (contexts, drop indicator rows, `DragAndDropHooks`) lives in `./collection.tsx`, re-exported
//   here: a collection without `dragAndDropHooks` reaches no hook module.
import type { Key } from "../collections/types.ts";
import { useDraggableCollectionState, type DraggableCollectionState, type DraggableCollectionStateOptions } from "../state/draggable-collection.ts";
import { useDroppableCollectionState, type DroppableCollectionState, type DroppableCollectionStateOptions } from "../state/droppable-collection.ts";
import type { DragAndDrop, DragAndDropHooks } from "./collection.tsx";
import { DragPreview, type DragPreviewProps } from "./drag-preview.tsx";
import { isVirtualDragging } from "./drag-manager.ts";
import { ListDropTargetDelegate } from "./list-drop-target-delegate.ts";
import type { DraggableCollectionProps, DragItem, DroppableCollectionProps, DropTarget, DropTargetDelegate } from "./types.ts";
import { useDraggableCollection } from "./use-draggable-collection.tsx";
import { useDraggableItem } from "./use-draggable-item.ts";
import { useDropIndicator } from "./use-drop-indicator.ts";
import { useDroppableCollection, type DroppableCollectionOptions } from "./use-droppable-collection.tsx";
import { useDroppableItem } from "./use-droppable-item.tsx";

export * from "./types.ts";
export { DROP_OPERATION, DROP_EFFECT_TO_DROP_OPERATION, DROP_OPERATION_TO_DROP_EFFECT, EFFECT_ALLOWED } from "./constants.ts";
export { DIRECTORY_DRAG_TYPE, isDirectoryDropItem, isFileDropItem, isTextDropItem } from "./utils.ts";
export { useDrag, type DragOptions, type DragResult } from "./use-drag.ts";
export { useDrop, type DropOptions, type DropResult } from "./use-drop.tsx";
export { useDraggableCollection, type DraggableCollectionOptions } from "./use-draggable-collection.tsx";
export { useDraggableItem, type DraggableItemProps, type DraggableItemResult } from "./use-draggable-item.ts";
export { useDroppableCollection, type DroppableCollectionOptions, type DroppableCollectionResult } from "./use-droppable-collection.tsx";
export { useDroppableItem, type DroppableItemOptions, type DroppableItemResult } from "./use-droppable-item.tsx";
export { useDropIndicator, type DropIndicatorAria } from "./use-drop-indicator.ts";
export { ListDropTargetDelegate, type ListDropTargetDelegateOptions } from "./list-drop-target-delegate.ts";
export { DragPreview, createDragPreviewRenderer, type DragPreviewProps } from "./drag-preview.tsx";
export { isVirtualDragging } from "./drag-manager.ts";
export { useDraggableCollectionState, type DraggableCollectionState, type DraggableCollectionStateOptions };
export { useDroppableCollectionState, type DroppableCollectionState, type DroppableCollectionStateOptions };
export {
  DragAndDropContext,
  DropIndicator,
  DropIndicatorContext,
  afterDropIndicatorKeys,
  dragPreviewOf,
  dropIndicatorRenderProps,
  dropIndicatorRow,
  useDndPersistedKeys,
  useRenderDropIndicator,
  type DragAndDrop,
  type DragAndDropContextValue,
  type DragAndDropHooks,
  type DropIndicatorProps,
  type DropIndicatorRenderProps,
} from "./collection.tsx";

// ---------------------------------------------------------------------------------------------
// useDragAndDrop.tsx
// ---------------------------------------------------------------------------------------------

export interface DragAndDropOptions<T = object> extends Omit<DraggableCollectionProps<T>, "preview" | "getItems">, DroppableCollectionProps {
  /** A function that returns the items being dragged. If not specified, we assume that the collection is not draggable. */
  getItems?: ((keys: Set<Key>, items: T[]) => DragItem[]) | undefined;
  /**
   * A function that renders a drag preview, which is shown under the user's cursor while dragging. By default, a copy
   * of the dragged element is rendered.
   */
  renderDragPreview?: ((items: DragItem[]) => unknown | { element: unknown; x: number; y: number }) | undefined;
  /**
   * A function that renders a drop indicator element between two items in a collection. This should render a
   * `<DropIndicator>` element. If this function is not provided, a default DropIndicator is provided.
   */
  renderDropIndicator?: ((target: DropTarget) => unknown) | undefined;
  /** A custom delegate object that provides drop targets for pointer coordinates within the collection. */
  dropTargetDelegate?: DropTargetDelegate | undefined;
  /** Whether the drag and drop events should be disabled. */
  isDisabled?: boolean | undefined;
}

/** `{ ...props, ...options }` keeping accessor properties (a collection passes getters, e.g. its keyboard delegate). */
const withOptions = <P extends object>(props: P, options: object): P =>
  Object.defineProperties(Object.defineProperties({}, Object.getOwnPropertyDescriptors(props)), Object.getOwnPropertyDescriptors(options)) as P;

/**
 * Provides the hooks required to enable drag and drop behavior for a drag and drop compatible collection component.
 * Rivet: call it once (a component body or module scope); the options are read when the collection's hooks run.
 */
export function useDragAndDrop<T = object>(options: DragAndDropOptions<T>): DragAndDrop<T> {
  const { onDrop, onInsert, onItemDrop, onReorder, onMove, onRootDrop, getItems, renderDragPreview, renderDropIndicator, dropTargetDelegate } = options;
  const isDraggable = !!getItems;
  const isDroppable = !!(onDrop || onInsert || onItemDrop || onReorder || onMove || onRootDrop);
  const hooks = {} as DragAndDropHooks<T>;
  if (isDraggable) {
    hooks.useDraggableCollectionState = (props) => useDraggableCollectionState(withOptions(props, options) as DraggableCollectionStateOptions<T>);
    hooks.useDraggableCollection = useDraggableCollection;
    hooks.useDraggableItem = useDraggableItem;
    hooks.DragPreview = DragPreview;
    hooks.renderDragPreview = renderDragPreview as DragPreviewProps["children"] | undefined;
    hooks.isVirtualDragging = isVirtualDragging;
  }
  if (isDroppable) {
    hooks.useDroppableCollectionState = (props) => useDroppableCollectionState(withOptions(props, options));
    hooks.useDroppableItem = (o, state, ref) => useDroppableItem(o, state, ref);
    hooks.useDroppableCollection = (props, state, ref) => useDroppableCollection(withOptions(props, options) as DroppableCollectionOptions, state, ref);
    hooks.useDropIndicator = (props, state, ref) => useDropIndicator(props, state, ref);
    hooks.renderDropIndicator = renderDropIndicator;
    hooks.dropTargetDelegate = dropTargetDelegate;
    hooks.ListDropTargetDelegate = ListDropTargetDelegate;
  }
  return { dragAndDropHooks: hooks };
}
