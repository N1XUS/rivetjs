import { DropListGroup } from "@rivetjs/cdk/drag-drop";
import type { DropListGroupProps } from "@rivetjs/cdk/drag-drop";
import { resumedId } from "@rivetjs/cdk/id";
import { Provider } from "@rivetjs/runtime/dom";
import type { JSX } from "@rivetjs/runtime/jsx-runtime";

import { kanbanVariants } from "../../../styles/src/components/kanban/index.ts";
import type { KanbanVariants } from "../../../styles/src/components/kanban/index.ts";
import { dropOnFocusOut, handleMoveKey } from "./board-events.ts";
import type { BoardMoves } from "./board-events.ts";
import { KanbanContext } from "./context.ts";
import type { KanbanContextValue } from "./context.ts";
import type { KanbanCardMove } from "./grab.ts";
import { KANBAN_MESSAGES } from "./messages.ts";
import type { KanbanMessages } from "./messages.ts";

const SLOTS: Record<string, ReturnType<typeof kanbanVariants>> = {};
/** Keeps the classes of each size, so that they are put together once. */
const slotsFor = (size: KanbanVariants["size"]) => (SLOTS[String(size)] ??= kanbanVariants({ size }));

/** What an app passes to `Kanban`, which connects all lists inside for dragging. */
export interface KanbanRootProps extends DropListGroupProps, KanbanVariants {
  /**
   * Keyboard moves: a focused card is picked up with Space / Enter, moved with the arrow keys, dropped with Space / Enter
   * and put back with Escape; every step calls this with the target (`createKanban().onCardMove`). Read once.
   */
  onCardMove?: (move: KanbanCardMove) => void;
  /**
   * A keyboard move ended where it did not start (Space / Enter, or focus leaving a picked-up card): `from` = where it was picked up,
   * Escape never fires it. Commit here what each `onCardMove` step only previews. Pointer drags: the list's `onDropped`. Read once.
   */
  onCardDrop?: (move: KanbanCardMove) => void;
  /** Screen reader texts of keyboard moves (English defaults). */
  messages?: Partial<KanbanMessages>;
}

/** The board: a card can be dragged from any list inside to any other. */
export const KanbanRoot = (props: KanbanRootProps): JSX.Element => {
  const { size, class: className, children, onCardMove, onCardDrop, messages, ...rest } = props;
  if (!onCardMove)
    return (
      <DropListGroup
        {...rest}
        class={slotsFor(size).base({ class: className })}
        data-size={size ?? "md"}
        data-slot="kanban"
      >
        {children}
      </DropListGroup>
    );
  const describedBy = resumedId();
  const describedBySelection = resumedId();
  const context: KanbanContextValue = { keyboard: true, describedBy, describedBySelection };
  const moves: BoardMoves = { onCardMove, onCardDrop, messages };
  return (
    <DropListGroup
      {...rest}
      class={slotsFor(size).base({ class: className })}
      data-size={size ?? "md"}
      data-slot="kanban"
      onKeyDown={(event: KeyboardEvent) => handleMoveKey(event, moves)}
      onFocusOut={(event: FocusEvent) => dropOnFocusOut(event, moves)}
    >
      <Provider token={KanbanContext} value={context}>
        {children as never}
      </Provider>
      <span id={describedBy} hidden>
        {messages?.instructions ?? KANBAN_MESSAGES.instructions}
      </span>
      <span id={describedBySelection} hidden>
        {messages?.selectionInstructions ?? KANBAN_MESSAGES.selectionInstructions}
      </span>
    </DropListGroup>
  );
};
