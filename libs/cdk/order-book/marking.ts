import { tick } from "../gestures/index.tsx";
import { orderFor, orderOf, sideOf } from "./book.ts";
import type { BookLevel, BookOrder, BookSide } from "./book.ts";
import type { OrderBookOptions } from "./types.ts";

/** How deep a mark goes: a count of levels, so it stays at the same depth when the prices change. */
export interface Reach {
  /** The side of the book that is marked. */
  side: BookSide;
  /** How many levels are marked, counted from the middle. */
  count: number;
}

/** What the marking needs from the book around it. */
interface MarkingSources {
  /** The options of the app, read at the moment they are needed. */
  options: OrderBookOptions;
  /** How many rows each side has. */
  countOf: () => number;
  /** Shows the order on the page, each time it was worked out again. */
  show: (order: BookOrder | null, reach: Reach | null) => void;
}

/** The levels of one side as they are at this moment, best price first. */
export const levelsOf = (options: OrderBookOptions, side: BookSide): readonly BookLevel[] =>
  side === "ask" ? options.asks : options.bids;

/** Tells whether two marks end at the same level. */
const isSameReach = (one: Reach | null, other: Reach | null): boolean =>
  one?.side === other?.side && one?.count === other?.count;

/** Tells whether two orders take and cost the same. */
const isSameOrder = (one: BookOrder | null, other: BookOrder | null): boolean =>
  one?.amount === other?.amount && one?.side === other?.side && one?.cost === other?.cost;

/** The marks on one book, made by `createMarking`. */
export type Marking = ReturnType<typeof createMarking>;

/** Which order is marked: the one under the finger, else the pressed one, else the order of somebody else. */
export function createMarking({ options, countOf, show }: MarkingSources) {
  /** Under the finger, the mouse or the keys. */
  let over: Reach | null = null;
  /** Kept by a press or by Enter. */
  let picked: Reach | null = null;
  let order: BookOrder | null = null;

  /** What a person marks here, `null` when only a form does. */
  const reachOf = (): Reach | null => over ?? picked;
  /** The order that takes all levels of a mark. */
  const orderTo = ({ side, count }: Reach): BookOrder =>
    orderOf(side === "ask" ? "buy" : "sell", levelsOf(options, side), count);

  /** Works out which order is marked with the levels of this moment. */
  const findOrder = (): BookOrder | null => {
    const reach = reachOf();
    if (reach) return orderTo(reach);
    const given = options.order;
    if (!given || !(given.amount > 0)) return null;
    const levels = levelsOf(options, sideOf(given)).slice(0, countOf());
    return orderFor(given.side, levels, given.amount);
  };

  /** Works the order out again, shows it, and tells the app when a person marked another one. */
  function refresh(): void {
    const before = order;
    order = findOrder();
    show(order, reachOf());
    if (reachOf() && !isSameOrder(before, order)) options.onOrder?.(order);
  }

  /** Marks down to the level under the mouse or the keys, `null` for none. */
  function moveTo(next: Reach | null): void {
    if (isSameReach(next, over)) return;
    const wasMarked = reachOf() !== null;
    over = next;
    refresh();
    if (wasMarked && !reachOf()) options.onOrder?.(null);
  }

  /** Keeps a mark, or lets go of the one that is kept: with `null`, or with the same mark again. */
  function toggle(next: Reach | null): void {
    const isKept = next !== null && picked !== null && isSameReach(next, picked);
    const wasMarked = reachOf() !== null;
    picked = isKept ? null : next;
    if (isKept) over = null;
    refresh();
    if (picked) options.onPick?.(orderTo(picked));
    else if (wasMarked && !reachOf()) options.onOrder?.(null);
  }

  return {
    /** The marked order, as it was worked out last. */
    get order(): BookOrder | null {
      return order;
    },
    /** What is under the finger, the mouse or the keys. */
    get over(): Reach | null {
      return over;
    },
    /** Tells whether a person has marked something, over it or pressed. */
    isMarked: (): boolean => reachOf() !== null,
    /** Tells whether a level is kept by a press. */
    isPicked: (): boolean => picked !== null,
    refresh,
    moveTo,
    toggle,

    /** Marks down to the level under a finger, which feels a tick at each one. */
    slideTo(next: Reach | null): void {
      if (next && !options.isSilent && !isSameReach(next, over)) tick(4);
      moveTo(next);
    },
    /** Keeps a mark, also when it is kept already. */
    keep(next: Reach): void {
      picked = null;
      toggle(next);
    },
    /** Lets go of everything a person has marked. */
    letGo(): void {
      const wasMarked = reachOf() !== null;
      over = picked = null;
      refresh();
      if (wasMarked && !reachOf()) options.onOrder?.(null);
    },
    /** Forgets the pressed level without showing it: the next `refresh` does. */
    forgetPicked(): void {
      picked = null;
    },
  };
}
