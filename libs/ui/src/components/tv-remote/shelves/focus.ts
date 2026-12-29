import type { TvPlace } from "@rivetjs/cdk/tv-remote";
import { computed, signal, untrack } from "@rivetjs/reactivity";

import type { TvShelf, TvShelfItem } from "./context.ts";

/** The first picture of the first row. */
export const START: TvPlace = { row: 0, column: 0 };

/** The props that say which picture has the focus and whether it is open. */
export interface ShelvesFocusProps<T extends TvShelfItem> {
  /** One or two rows of pictures. Give the focused one another place and the focus goes with it. */
  rows: readonly TvShelf<T>[];
  /** Which picture has the focus. Leave it out and the shelves keep it. */
  focused?: TvPlace;
  /** Which picture has the focus at first, when the shelves keep it. */
  defaultFocused?: TvPlace;
  /** Called when the focus went to another picture. */
  onFocusedChange?: (focused: TvPlace, item: T) => void;
  /** The focused picture fills the screen. Leave it out and the shelves keep it. */
  isOpen?: boolean;
  /** Whether it is open at first, when the shelves keep it. */
  defaultOpen?: boolean;
  /** Called when the picture was opened or went back. */
  onOpenChange?: (isOpen: boolean, item: T) => void;
}

/** Which picture has the focus, and whether it fills the screen. */
export interface ShelvesFocus<T extends TvShelfItem> {
  /** The place of the focused picture. */
  place(): TvPlace;
  /** The focused picture, if there is any. */
  item(): T | undefined;
  /** Whether the focused picture fills the screen. */
  isOpen(): boolean;
  /** Moves the focus, if there is a picture at that place. */
  focus(next: TvPlace): void;
  /** Opens the focused picture, or sends it back. */
  open(isOpen: boolean): void;
}

/** Where the focus was, and on which picture. */
interface Kept extends TvPlace {
  /** The picture there: other rows may come, and the focus stays on it. */
  id: string | undefined;
}

/** Holds focus and open picture, each of them only when the app does not. */
export function createShelvesFocus<T extends TvShelfItem>(props: ShelvesFocusProps<T>): ShelvesFocus<T> {
  /** The picture at a place, if there is one. */
  const itemAt = ({ row, column }: TvPlace): T | undefined => props.rows[row]?.items[column];
  /** A place together with the picture that stands there now. */
  const keep = ({ row, column }: TvPlace): Kept => ({ row, column, id: itemAt({ row, column })?.id });
  const kept = signal(untrack(() => keep(props.defaultFocused ?? START)));
  const keptOpen = signal(untrack(() => props.defaultOpen ?? false));
  const place = computed((): TvPlace => {
    if (props.focused) return props.focused;
    const at = kept();
    if (itemAt(at)?.id === at.id) return at;
    return findItem(props.rows, at.id) ?? nearestPlace(props.rows, at);
  });
  /** The last picture that had the focus: the open one can go back although its rows are gone. */
  let last = untrack(() => itemAt(place()));
  const focus: ShelvesFocus<T> = {
    place,
    item: () => itemAt(place()),
    isOpen: () => props.isOpen ?? keptOpen(),
    focus(next) {
      const now = place();
      const target = itemAt(next);
      if (!target || (next.row === now.row && next.column === now.column)) return;
      kept.set(keep(next));
      props.onFocusedChange?.(next, target);
    },
    open(next) {
      const now = focus.item();
      last = now ?? last;
      if (next === focus.isOpen() || (next && !now)) return;
      keptOpen.set(next);
      if (last) props.onOpenChange?.(next, last);
    },
  };
  return focus;
}

/** The place where a picture stands now, if it is still there. */
const findItem = (rows: readonly TvShelf[], id: string | undefined): TvPlace | undefined => {
  for (const [row, { items }] of rows.entries()) {
    const column = items.findIndex((item) => item.id === id);
    if (column >= 0) return { row, column };
  }
  return undefined;
};

/** The place itself, or the last one when the rows have become shorter. */
const nearestPlace = (rows: readonly TvShelf[], at: TvPlace): TvPlace => {
  const row = Math.min(at.row, Math.max(0, rows.length - 1));
  const last = Math.max(0, (rows[row]?.items.length ?? 0) - 1);
  return { row, column: Math.min(at.column, last) };
};
