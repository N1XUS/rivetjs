import { createContext, useContext } from "@rivetjs/reactivity";

/** The selection and the size of the grid, with the ways to change them. `useSelectGrid()` returns it. */
export interface SelectGridState {
  /** The ids of the selected items, in the order they were selected. */
  selectedKeys: () => ReadonlySet<string>;
  /** Whether the item with this id is selected. */
  isSelected: (id: string) => boolean;
  /** Selects an item, or takes it out. */
  toggle: (id: string) => void;
  /** Selects every item that is not disabled. */
  selectAll: () => void;
  /** Takes every item out of the selection. */
  clear: () => void;
  /** How many items stand in a row now. */
  columns: () => number;
  /**
   * Asks for another number of items in a row, kept between `minColumns` and `maxColumns`. The pictures move
   * to their new places.
   */
  setColumns: (columns: number) => void;
}
/** What a function child of an item or its check mark gets. */
export interface SelectGridItemState {
  /** Whether this item is selected right now. */
  isSelected: () => boolean;
  /** Its place in the selection, from 0, to write a number on it. -1 while it is not selected. */
  position: () => number;
  /** Whether the item or the whole grid is disabled. */
  isDisabled: () => boolean;
}

/** What the grid shares with its items. */
export interface SelectGridContextValue {
  /** The selection and the size of the grid, also for the app. */
  state: SelectGridState;
  /** The place of an item in the selection, -1 when it is not selected. */
  positionOf: (id: string) => number;
  /** Whether the whole grid is disabled. */
  isDisabled: () => boolean;
  /** Does what a click on this item means now: open it or select it. */
  click: (item: HTMLElement) => void;
}

/** Connects the grid with its items and your own parts. */
export const SelectGridContext = createContext<SelectGridContextValue | undefined>(undefined);
/** Connects an item with its check mark. */
export const SelectGridItemContext = createContext<SelectGridItemState | undefined>(undefined);
/** What the grid shares, for one of its parts. Outside of a grid it throws and names the part. */
export const useGrid = (part: string): SelectGridContextValue => {
  const context = useContext(SelectGridContext);
  if (!context) throw new Error(`${part} outside SelectGrid`);
  return context;
};
/** The selection and the number of columns, for your own parts inside a `SelectGrid`. */
export const useSelectGrid = (): SelectGridState => useGrid("useSelectGrid()").state;
