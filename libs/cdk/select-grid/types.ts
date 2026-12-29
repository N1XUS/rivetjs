import type { Gesture } from "../gestures/index.tsx";

/** What the grid needs from its owner, who keeps the selection and the number of columns. Read at each use. */
export interface SelectGridOptions {
  /** Keeps people from selecting and opening items and from changing their size. */
  isDisabled?: boolean;
  /** Turns off the short vibration with which a phone answers. */
  isSilent?: boolean;
  /** The `data-key`s of the items that are selected now. */
  selectedKeys: ReadonlySet<string>;
  /** Called with every item that joins or leaves, also while the finger is down. */
  onSelectionChange: (keys: Set<string>) => void;
  /**
   * Opens an item: a tap while nothing is selected, and Enter. A hold or a sweep starts the selection then,
   * from there on a tap selects; Space always does. Without it a tap and Enter select.
   */
  onAction?: (key: string) => void;
  /** How many items stand in a row now. */
  columns: number;
  /** Where spreading two fingers stops, with the largest items. @default 3 */
  minColumns?: number;
  /** Where pinching two fingers stops, with the smallest items. @default 6 */
  maxColumns?: number;
  /** Asks for another number of items in a row. Write it to `--select-grid-columns`. */
  onColumnsChange: (columns: number) => void;
}

/** What `attachSelectGrid` returns: the ways to select, and handlers for the events of the grid. */
export interface SelectGridController extends Gesture {
  /** Does what a click on an item means now: opens it (`onAction`) or selects it. */
  activate(item: HTMLElement): void;
  /** Selects an item, or takes it out. */
  toggle(item: HTMLElement): void;
  /** Selects every item that is not disabled. */
  selectAll(): void;
  /** Takes every item out of the selection. */
  clear(): void;
  /**
   * Handles a key: arrows, Home and End, with Shift to select; + and - for the size; Control or Command + A;
   * Escape.
   */
  key(event: KeyboardEvent): void;
  /** Makes the grid one stop for the Tab key. */
  focus(event: FocusEvent): void;
}

/** A point of the window, in pixels. */
export interface Point {
  /** Pixels from the left edge of the window. */
  x: number;
  /** Pixels from the upper edge of the window. */
  y: number;
}
