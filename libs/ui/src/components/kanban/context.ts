import type { ListState } from "@rivetjs/cdk/collections/list-state";
import { createContext } from "@rivetjs/reactivity";

/** What the board tells its lists and cards about keyboard moves; empty without `onCardMove`. */
export interface KanbanContextValue {
  /** Whether cards take the focus and move with the keyboard. */
  keyboard?: boolean;
  /** Id of the instructions that describe every card to a screen reader. */
  describedBy?: string;
  /** Id of the instructions for cards that can also be selected, where Enter picks up. */
  describedBySelection?: string;
}

export const KanbanContext = createContext<KanbanContextValue>({});

/** What a list with selection gives to its cards. */
export interface KanbanListContextValue {
  /** Which cards are selected and which one has the focus. */
  state: ListState;
}

/** Is `null` in a list without selection. */
export const KanbanListContext = createContext<KanbanListContextValue | null>(null);
