import type { TvPlace } from "@rivetjs/cdk/tv-remote";
import { createContext, useContext } from "@rivetjs/reactivity";

/** One picture, such as a film. Add what else you need: every function gets your own type. */
export interface TvShelfItem {
  /** Tells it apart from all others, also in other rows. */
  id: string;
  /** What is written on it when it is open, and spoken. */
  title: string;
  /** Address of a picture, 12 by 7. */
  src: string;
}

/** A row of pictures with its title. */
export interface TvShelf<T extends TvShelfItem = TvShelfItem> {
  /** Tells two rows of one title apart. @default the title */
  id?: string;
  /** What stands above the row. */
  title: string;
  /** The pictures, in the order they are read. */
  items: readonly T[];
}

/** The shelves now, and what is open on them. */
export interface TvRemoteShelvesState<T extends TvShelfItem = TvShelfItem> {
  /** All rows, from the top. */
  rows: () => readonly TvShelf<T>[];
  /** The focused one, also the one that is open. */
  item: () => T | undefined;
  /** Whether the focused picture fills the screen. */
  isOpen: () => boolean;
  /** 0 to 1, how much of the opened one was seen. */
  progress: () => number | undefined;
  /** Sends the open picture back to its shelf. */
  close: () => void;
}

/** One picture on a shelf, for a function as its children. */
export interface TvRemoteItemState<T extends TvShelfItem = TvShelfItem> {
  /** The picture itself, as the app gave it. */
  item: () => T;
  /** Whether it has the focus now. */
  isFocused: () => boolean;
  /** Whether it fills the screen now. */
  isOpen: () => boolean;
}

/** What the shelves share with their parts. */
export interface ShelvesContextValue {
  /** The shelves as an app gets them. */
  shelves: TvRemoteShelvesState;
  /** The place of the focused picture. */
  place: () => TvPlace;
  /** Rows of a page that came from a server wake with the script that moves them. */
  isAwake: () => boolean;
  /** Whether the app says how much was seen. */
  hasProgress: () => boolean;
}

export const ShelvesContext = createContext<ShelvesContextValue | null>(null);

/** The column that has the focus in the row around, -1 when it is in another one. */
export const ShelfContext = createContext<(() => number) | null>(null);

/** Gives a part what the shelves share, and names the part when there are none. */
export const useShelves = (part: string): ShelvesContextValue => {
  const context = useContext(ShelvesContext);
  if (!context) throw new Error(`${part} outside TvRemote.Shelves`);
  return context;
};
