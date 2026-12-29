import { DropList } from "@rivetjs/cdk/drag-drop";
import type { DropListProps } from "@rivetjs/cdk/drag-drop";
import { resumedId } from "@rivetjs/cdk/id";
import { useContext } from "@rivetjs/reactivity";
import { Provider } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import { kanbanVariants } from "../../../styles/src/components/kanban/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { KanbanContext, KanbanListContext } from "./context.ts";
import type { KanbanListContextValue } from "./context.ts";
import { handleListEvent, handleListKey, isKeyOfMove } from "./list-events.ts";
import { createSelectableList, selectedKeysOf } from "./list-selection.ts";
import type { CardSelectionProps } from "./list-selection.ts";
import { textOf } from "./text-of.ts";

const SLOTS = kanbanVariants();

// `selectableCollectionKeys` of the cdk, written out: that module loads with the first event.
const NAV_KEYS = "ArrowDown ArrowUp ArrowLeft ArrowRight Home End PageUp PageDown";

/** What a list of cards takes: a place to drop cards on, whose cards can also be selected. */
export interface KanbanCardListProps<T = string> extends DropListProps<T>, CardSelectionProps {
  /** Shown while the list has no cards (CSS `:has()`, rendered once). */
  renderEmptyState?: () => Content;
}

/** The cards of one column. Without `selectionMode` it is only a place to drop cards on. */
export const KanbanCardList = <T,>(props: KanbanCardListProps<T>): JSX.Element => {
  const {
    class: className,
    children,
    renderEmptyState,
    selectionMode,
    selectionBehavior,
    selectedKeys: _selectedKeys,
    defaultSelectedKeys,
    onSelectionChange,
    disabledKeys,
    disallowEmptySelection,
    escapeKeyBehavior,
    onAction,
    ...rest
  } = props;
  const column = textOf(rest.data);
  /** Draws the empty state, inside the list below: created out here, a resumed page could not take it over. */
  const empty = () =>
    renderEmptyState ? (
      <div class={SLOTS.empty()} data-slot="kanban-empty">
        {renderEmptyState()}
      </div>
    ) : null;
  if (!selectionMode || selectionMode === "none")
    return (
      <DropList
        {...(rest as DropListProps<T>)}
        class={composeSlotClassName(SLOTS.cardList, className)}
        data-slot="kanban-card-list"
        data-kanban-column={column as never}
      >
        {children}
        {empty()}
      </DropList>
    );
  const board = useContext(KanbanContext);
  const list = createSelectableList({
    id: resumedId(),
    selectionMode,
    selectionBehavior,
    selectedKeys: selectedKeysOf(props),
    defaultSelectedKeys,
    onSelectionChange,
    disabledKeys,
    disallowEmptySelection,
    escapeKeyBehavior,
    onAction,
  });
  const { state } = list;
  const context: KanbanListContextValue = { state };
  /** Tells whether the board takes this key, to move the card with it. */
  const isForBoard = (event: KeyboardEvent): boolean => !!board.keyboard && isKeyOfMove(event);
  /** Handles a key that is not for the board. */
  const handleKeyDown = (event: KeyboardEvent): void => {
    if (!isForBoard(event)) handleListKey(event, list);
  };
  /** Handles the end of a key that is not for the board. */
  const handleKeyUp = (event: KeyboardEvent): void => {
    if (!isForBoard(event)) handleListEvent("keyup", event, list);
  };
  return (
    <DropList
      {...(rest as DropListProps<T>)}
      class={composeSlotClassName(SLOTS.cardList, className)}
      data-slot="kanban-card-list"
      data-kanban-column={column as never}
      role="grid"
      aria-multiselectable={selectionMode === "multiple" ? "true" : undefined}
      tabIndex={(() => (state.selectionState.focusedKey() == null ? 0 : -1)) as never}
      data-collection={state.id}
      data-selection-mode={selectionMode}
      data-rk={NAV_KEYS}
      onKeyDown={handleKeyDown}
      onKeyUp={handleKeyUp}
      onFocusIn={(event: FocusEvent) => handleListEvent("focusin", event, list)}
      onFocusOut={(event: FocusEvent) => handleListEvent("focusout", event, list)}
      onMouseDown={(event: MouseEvent) => handleListEvent("mousedown", event, list)}
      onPointerDown={(event: PointerEvent) => handleListEvent("pointerdown", event, list)}
      onPointerUp={(event: PointerEvent) => handleListEvent("pointerup", event, list)}
      onPointerCancel={(event: PointerEvent) => handleListEvent("pointercancel", event, list)}
      onClick={(event: MouseEvent) => handleListEvent("click", event, list)}
    >
      <Provider token={KanbanListContext} value={context}>
        {children as never}
      </Provider>
      {empty()}
    </DropList>
  );
};
