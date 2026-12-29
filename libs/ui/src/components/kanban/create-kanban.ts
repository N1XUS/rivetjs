import type { DragDrop } from "@rivetjs/cdk/drag-drop";
import { signal } from "@rivetjs/reactivity";
import type { Signal } from "@rivetjs/reactivity";

import type { KanbanCardMove } from "./grab.ts";

/** Tells `createKanban` how to read your cards and how to move one. */
export interface KanbanOptions<T> {
  /** The cards (a plain array, or your own signal to share the board state). */
  initialItems: T[] | Signal<T[]>;
  /** Stable card key (`Drag` `data`). */
  getKey: (item: T) => string;
  /** Reads the column id of a card. */
  getColumn: (item: T) => string;
  /** The card moved to `column`: return the updated card. */
  setColumn: (item: T, column: string) => T;
  /** After a drop: the moved card, its column and its index there. */
  onMove?: (item: T, column: string, index: number) => void;
}

/** The cards of a board in one Signal, with all that moves them. */
export interface Kanban<T> {
  /** All cards, column by column or mixed. Write it to add or remove some. */
  items: Signal<T[]>;
  /** The cards of one column, in board order. */
  itemsOf: (column: string) => T[];
  /** Moves a card (by key) to `index` within `column`. */
  move: (key: string, column: string, index: number) => void;
  /** Moves a dragged card: pass it to `onDropped` of every `.CardList`. */
  onDropped: (event: DragDrop<string, string, string>) => void;
  /** `Kanban onCardMove` (keyboard moves): `move(key, column, index)`. */
  onCardMove: (move: KanbanCardMove) => void;
}

/** Holds the cards of a board and moves them, for drags and for the keyboard. */
export function createKanban<T>(options: KanbanOptions<T>): Kanban<T> {
  const { initialItems } = options;
  const items = (typeof initialItems === "function" ? initialItems : signal(initialItems)) as Signal<T[]>;

  /** Picks the cards of one column out of a list of cards. */
  const inColumn = (cards: T[], column: string): T[] =>
    cards.filter((card) => options.getColumn(card) === column);

  /** Puts a card at a place of a column, or at its end when the place is further than that. */
  const move = (key: string, column: string, index: number): void => {
    const all = items();
    const from = all.findIndex((item) => options.getKey(item) === key);
    if (from < 0) return;
    const others = all.slice(0, from).concat(all.slice(from + 1));
    const moved = options.setColumn(all[from]!, column);
    const neighbours = inColumn(others, column);
    const place = Math.max(0, Math.min(index, neighbours.length));
    others.splice(indexAmongAll(others, neighbours, place), 0, moved);
    items.set(others);
    options.onMove?.(moved, column, place);
  };

  const board: Kanban<T> = {
    items,
    itemsOf: (column) => inColumn(items(), column),
    move,
    onDropped: (event) => move(event.item.data, event.container.data, event.currentIndex),
    onCardMove: ({ key, column, index }) => move(key, column, index),
  };
  return board;
}

/** Turns a place in a column into a place among all cards: before the card that stands there, or after the last one. */
function indexAmongAll<T>(all: T[], column: T[], place: number): number {
  if (!column.length) return all.length;
  if (place < column.length) return all.indexOf(column[place]!);
  return all.indexOf(column[column.length - 1]!) + 1;
}
