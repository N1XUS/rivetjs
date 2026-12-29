import type { ListState } from "@rivetjs/cdk/collections/list-state";
import type { Key, Selection, SelectionBehavior, SelectionMode } from "@rivetjs/cdk/collections/types";
import type { GridListShared } from "@rivetjs/cdk/grid-list/behaviour";
import { createMultipleSelectionState } from "@rivetjs/cdk/selection/state";
import type { Signal } from "@rivetjs/reactivity";

/** The props of a `.CardList` that let people select its cards. */
export interface CardSelectionProps {
  /** Card selection (RAC GridList semantics; keys = the cards' `data` as strings). @default "none" */
  selectionMode?: SelectionMode;
  /** How multiple selection behaves: `"toggle"` (each press toggles) or `"replace"` (a press replaces, Shift / Mod extend). @default "toggle" */
  selectionBehavior?: SelectionBehavior;
  /** The selected card keys: a signal (two-way) or a value (controlled). */
  selectedKeys?: Signal<Selection> | "all" | Iterable<Key>;
  /** The initially selected card keys (uncontrolled). */
  defaultSelectedKeys?: "all" | Iterable<Key>;
  /** Called with all selected keys when the selection changes. */
  onSelectionChange?: (keys: Selection) => void;
  /** Card keys that cannot be selected or focused. */
  disabledKeys?: Iterable<Key>;
  /** Whether the last selected card cannot be deselected. */
  disallowEmptySelection?: boolean;
  /** Whether Escape clears the selection. @default "clearSelection" */
  escapeKeyBehavior?: "clearSelection" | "none";
  /** Called when a card is actioned (Enter without board keyboard moves, a press with `selectionBehavior="replace"`). */
  onAction?: (key: Key) => void;
}

/** One list with selection, as the event handlers in `selection.ts` need it. */
export interface KanbanSelectableList {
  /** Which cards are selected and which one has the focus. */
  state: ListState;
  /** How presses and keys behave, the same for all cards. */
  shared: GridListShared;
  /** Whether Escape clears the selection of this list. */
  escapeKeyBehavior?: "clearSelection" | "none" | undefined;
  /** Hears of a card that is opened instead of selected. */
  onAction?: ((key: Key) => void) | undefined;
}

/** What creates a list with selection: the props, with `selectedKeys` as the state wants it. */
interface SelectableListOptions extends Omit<CardSelectionProps, "selectedKeys"> {
  /** Ties the cards to their list in the page. */
  id: string;
  /** The Signal of the app, an accessor over its value, or nothing. */
  selectedKeys: Signal<Selection> | (() => Selection) | undefined;
}

/** Tells a two-way Signal from keys that the app keeps itself. */
const isSignal = (keys: CardSelectionProps["selectedKeys"]): keys is Signal<Selection> =>
  typeof keys === "function" && typeof keys.set === "function";

/** Reads `selectedKeys`: a Signal is written as well, a value is read again whenever the app changes it. */
export function selectedKeysOf(props: CardSelectionProps): SelectableListOptions["selectedKeys"] {
  const given = props.selectedKeys;
  if (given == null || isSignal(given)) return given;
  return () => {
    const keys = props.selectedKeys as "all" | Iterable<Key> | undefined;
    return keys === "all" ? "all" : new Set(keys ?? []);
  };
}

/** Creates the selection of one list. It holds no items: the rendered cards are the collection. */
export function createSelectableList(options: SelectableListOptions): KanbanSelectableList {
  const { id, disabledKeys, escapeKeyBehavior, onAction, ...selection } = options;
  const disabled = disabledKeys ? new Set(disabledKeys) : new Set<Key>();
  return {
    state: {
      id,
      selectionState: createMultipleSelectionState({ ...selection, disabledKeys: disabled }),
      disabledKeys: disabled,
      items: undefined,
      children: undefined,
      collection: undefined,
      filter: undefined,
      suppressTextValueWarning: true,
      layoutDelegate: undefined,
    },
    // Selects when the press ends, as React Aria does where cards can be dragged.
    shared: {
      id,
      onAction,
      linkBehavior: "action",
      keyboardNavigationBehavior: "arrow",
      shouldSelectOnPressUp: true,
    },
    escapeKeyBehavior,
    onAction,
  };
}
