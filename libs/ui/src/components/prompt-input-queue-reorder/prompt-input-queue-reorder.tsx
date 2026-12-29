import { Drag, DropList } from "@rivetjs/cdk/drag-drop";
import type { DragDrop } from "@rivetjs/cdk/drag-drop";
import { createContext, useContext } from "@rivetjs/reactivity";
import { Provider } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import { splitLive } from "../../utils/live.tsx";

// Written out: importing the variants would move them into the common chunk of every page with a composer.
const LIST = "prompt-input__queue-list";
const ROW = "prompt-input__queue-item";
/** Our class and the one of the app together. */
const withClass = (base: string, cls: string | undefined) => (cls ? base + " " + cls : base);
const ITEM = '[data-slot="prompt-input-queue-item"]';

/** Props of a part that is a `div`: its attributes, a class and what stands in it. */
type DivProps = Omit<JSX.IntrinsicElements["div"], "class" | "children"> & {
  /** Added to our classes, and wins over them. */
  class?: string;
  /** The rows of the list, or the `PromptInput.Queue.Item` parts of one row. */
  children?: Content;
};

/** Props of the list whose rows can be dragged into another order. */
interface PromptInputQueueReorderListProps<T = unknown> extends DivProps {
  /** The waiting prompts in the order of the rows. */
  values: readonly T[];
  /**
   * Called with a copy of `values` in the new order, after a drag or an Alt and arrow key. Store it to move
   * the rows.
   */
  onReorder: (values: T[]) => void;
  /** The way the rows stand and move: one below the other, or side by side. @default "y" */
  axis?: "x" | "y";
}

/** Props of one row that can be dragged. */
interface PromptInputQueueReorderItemProps<T = unknown> extends DivProps {
  /** The entry of `values` that this row shows, which goes along with the drag. */
  value?: T;
}

/** What the list shares with its rows, so that the arrow keys can move them. */
interface ReorderContext {
  /** Whether a row can go from one place to the other: both are in the list and not the same. */
  canMove: (from: number, to: number) => boolean;
  /** Hands the app the entries in their new order. */
  move: (from: number, to: number) => void;
  /** The way the rows stand, which picks the arrow keys. */
  axis: "x" | "y";
}

/** Connects the list with its rows. Outside of a list a row does not move. */
const QueueReorderContext = createContext<ReorderContext>({
  /** No row moves outside of a list. */
  canMove: () => false,
  /** Does nothing outside of a list. */
  move: () => {},
  axis: "y",
});

/** A copy of `values` with the entry at `from` moved to `to`. */
const moved = <T,>(values: readonly T[], from: number, to: number): T[] => {
  const next = values.slice();
  next.splice(to, 0, next.splice(from, 1)[0]!);
  return next;
};

/** The list of waiting prompts whose rows can be dragged. It stands in place of `PromptInput.Queue.List`. */
function PromptInputQueueReorderList<T>(props: PromptInputQueueReorderListProps<T>): JSX.Element {
  const [local, rest] = splitLive(props, ["class", "children", "values", "onReorder", "axis"]);
  const axis = local.axis === "x" ? "x" : "y";
  /** Whether both places are in the list and not the same. */
  const canMove = (from: number, to: number): boolean => {
    const length = local.values?.length ?? 0;
    return from !== to && from >= 0 && to >= 0 && from < length && to < length;
  };
  /** Hands the app the entries in their new order, if the move is possible. */
  const move = (from: number, to: number): void => {
    if (canMove(from, to)) local.onReorder(moved(local.values, from, to));
  };
  return (
    <DropList
      {...(rest as object)}
      class={withClass(LIST, local.class)}
      role="list"
      data-slot="prompt-input-queue-list"
      data-reorderable="true"
      data-axis={axis}
      orientation={axis === "x" ? "horizontal" : "vertical"}
      lockAxis={axis}
      onDropped={(event: DragDrop<unknown>) => move(event.previousIndex, event.currentIndex)}
    >
      <Provider token={QueueReorderContext} value={{ canMove, move, axis }}>
        {local.children}
      </Provider>
    </DropList>
  );
}

/**
 * One waiting prompt that is dragged by its whole row, or moved with Alt and an arrow key. Put the
 * `PromptInput.Queue.Item` parts in it.
 */
function PromptInputQueueReorderItem<T>(props: PromptInputQueueReorderItemProps<T>): JSX.Element {
  const context = useContext(QueueReorderContext);
  const [local, rest] = splitLive(props, ["class", "children", "value"]);
  const [back, forward] = context.axis === "x" ? ["ArrowLeft", "ArrowRight"] : ["ArrowUp", "ArrowDown"];
  return (
    <Drag
      {...(rest as object)}
      data={local.value}
      class={withClass(ROW, local.class)}
      role="listitem"
      tabIndex={0}
      aria-keyshortcuts={`Alt+${back} Alt+${forward}`}
      data-slot="prompt-input-queue-item"
      onKeyDown={(event: KeyboardEvent) => {
        const row = event.currentTarget as HTMLElement;
        const list = row.parentElement;
        if (!list || !event.altKey || event.target !== row || (event.key !== back && event.key !== forward))
          return;
        /** The rows as they stand on the page now. */
        const rowsOf = () => [...list.children].filter((el) => el.matches(ITEM)) as HTMLElement[];
        const from = rowsOf().indexOf(row);
        const to = from + (event.key === back ? -1 : 1);
        if (!context.canMove(from, to)) return;
        event.preventDefault();
        // The moved row loses the focus, and the app's change is on the page only after this handler.
        setTimeout(() => {
          context.move(from, to);
          const target = row.isConnected ? row : rowsOf()[to];
          if (target && target !== target.ownerDocument.activeElement) target.focus();
        });
      }}
    >
      {local.children}
    </Drag>
  );
}

export { PromptInputQueueReorderList, PromptInputQueueReorderItem };
export type { PromptInputQueueReorderListProps, PromptInputQueueReorderItemProps };
