import { Drag, DragHandle as DragHandlePrimitive, DragPlaceholder } from "@rivetjs/cdk/drag-drop";
import type { DragHandleProps as DragHandlePrimitiveProps, DragProps } from "@rivetjs/cdk/drag-drop";
import { isFocusedKey, NOT_SELECTED, selectionOf } from "@rivetjs/cdk/selection/keyed";
import { setFocusedKey } from "@rivetjs/cdk/selection/state";
import { Icon } from "@rivetjs/kit/icon";
import { onCleanup, untrack, useContext } from "@rivetjs/reactivity";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";
import { GripVertical } from "lucide";

import { kanbanVariants } from "../../../styles/src/components/kanban/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import type { PartProps } from "../../utils/part-props.ts";
import { KanbanContext, KanbanListContext } from "./context.ts";
import { textOf } from "./text-of.ts";

const SLOTS = kanbanVariants();

/** What a card takes: something to drag, with a name of its own. */
export interface KanbanCardProps<T = string> extends DragProps<T> {
  /** Accessible name of the card (`aria-label` on the drag element; `role="group"`, or `"row"` in a selectable list). */
  textValue?: string;
}

/** One card. In a list with selection it is a row that can be selected, elsewhere only something to move. */
export const KanbanCard = <T,>(props: KanbanCardProps<T>): JSX.Element => {
  const { class: className, children, textValue, ...rest } = props;
  const board = useContext(KanbanContext);
  const list = useContext(KanbanListContext);
  const key = textOf(rest.data);
  if (!list)
    return (
      <Drag
        role={textValue ? "group" : undefined}
        aria-label={textValue}
        tabIndex={board.keyboard ? 0 : undefined}
        aria-describedby={board.keyboard ? board.describedBy : undefined}
        {...(rest as DragProps<T>)}
        class={composeSlotClassName(SLOTS.card, className)}
        data-slot="kanban-card"
        data-kanban-key={key as never}
      >
        {children}
      </Drag>
    );
  const { state } = list;
  const selection = state.selectionState;
  /** Reads the key again each time, because the `data` of a card may change. */
  const keyOf = () => (typeof key === "function" ? key() : (key ?? ""));
  /** Tells whether the list keeps people from selecting this card. */
  const isDisabled = () => state.disabledKeys.has(keyOf());
  /** Tells whether this card is among the selected ones. */
  const isSelected = () => !isDisabled() && selectionOf(selection, keyOf()) !== NOT_SELECTED;
  /** Writes the selection for screen readers, and nothing for a card that cannot be selected. */
  const ariaSelected = () => {
    if (isDisabled()) return undefined;
    return isSelected() ? "true" : "false";
  };
  // A card that goes to another list, or away, takes the focus of the list with it: the list has to stay reachable.
  onCleanup(() => {
    if (untrack(selection.focusedKey) === untrack(keyOf)) setFocusedKey(selection, null);
  });
  return (
    <Drag
      role="row"
      aria-label={textValue}
      aria-describedby={board.keyboard ? board.describedBySelection : undefined}
      {...(rest as DragProps<T>)}
      tabIndex={(() => (isFocusedKey(selection, keyOf()) ? 0 : -1)) as never}
      aria-selected={ariaSelected as never}
      aria-disabled={(() => (isDisabled() ? "true" : undefined)) as never}
      class={composeSlotClassName(SLOTS.card, className)}
      data-slot="kanban-card"
      data-kanban-key={key as never}
      data-key={key as never}
      data-collection={state.id}
      data-selected={(() => (isSelected() ? "true" : undefined)) as never}
    >
      <div role="gridcell" aria-colindex={1} style={{ display: "contents" }}>
        {children}
      </div>
    </Drag>
  );
};

/** The content of a card beside its grip. */
export const KanbanCardContent = (props: PartProps<"div">): JSX.Element => {
  const { class: className, children, ...rest } = props;
  return (
    <div class={composeSlotClassName(SLOTS.cardContent, className)} data-slot="kanban-card-content" {...rest}>
      {children}
    </div>
  );
};

/** What the grip of a card takes besides the props of the cdk part. */
export interface KanbanDragHandleProps extends DragHandlePrimitiveProps {
  /** Name of the default grip icon (the handle itself is not focusable, so its name sits on the `role="img"` icon). @default "Drag" */
  "aria-label"?: string;
}

/** A grip that starts the drag, which the rest of the card then does not. */
export const KanbanDragHandle = (props: KanbanDragHandleProps): JSX.Element => {
  const { class: className, children, "aria-label": label, ...rest } = props;
  return (
    <DragHandlePrimitive {...rest} class={composeSlotClassName(SLOTS.dragHandle, className)}>
      {children ?? <Icon icon={GripVertical} size={16} aria-label={label ?? "Drag"} />}
    </DragHandlePrimitive>
  );
};

/** What the mark for the place of a dragged card takes. */
export interface KanbanDropIndicatorProps {
  /** Height of the drop slot in px (`--kanban-drop-height`; default: CSS 64px). */
  height?: number;
  /** Added to our classes, and wins over them. */
  class?: string;
  /** What stands in the empty place, nothing by default. */
  children?: Content;
}

/** The slot shown where a dragged card will land (cdk `DragPlaceholder`); put it inside a `.Card`. */
export const KanbanDropIndicator = (props: KanbanDropIndicatorProps): JSX.Element => (
  <DragPlaceholder>
    <div
      class={composeSlotClassName(SLOTS.dropIndicator, props.class)}
      data-slot="kanban-drop-indicator"
      style={props.height == null ? undefined : { "--kanban-drop-height": `${props.height}px` }}
    >
      {props.children}
    </div>
  </DragPlaceholder>
);
