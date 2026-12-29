import { stopNumberRoll } from "../text-transition/index.tsx";
import type { BookLevel, BookOrder } from "./book.ts";
import type { Reach } from "./marking.ts";
import { rollTo, writeNumber } from "./number.ts";
import type { DrawMode } from "./row.ts";
import type { BookView, OrderBookOptions } from "./types.ts";

/** Finds one part of the book by the name in its `data-book-…` attribute. */
export type FindPart = <T extends HTMLElement = HTMLElement>(name: string) => T | null;

/** The price between two best ones, or the only one there is. `undefined` for an empty book. */
const middleOf = (ask: BookLevel | undefined, bid: BookLevel | undefined): number | undefined =>
  ask && bid ? (ask.price + bid.price) / 2 : (ask ?? bid)?.price;

/** Everything between the sides: the middle price, the words beside it, and the same words for the range input. */
export function createMiddle(root: HTMLElement, find: FindPart, options: OrderBookOptions) {
  const input = find<HTMLInputElement>("input");
  let priceElement = find("middle");
  let wordsElement = find("words");
  /** The middle price of the last book that had one. */
  let price: number | undefined;
  /** What the app was told last, to tell it only about changes. */
  let told: BookView | null = null;

  /** Tells the app what stands here when anything of it changed. */
  function tell(order: BookOrder | null, gap: number): void {
    const next: BookView = { order, middle: price ?? 0, gap };
    if (told && isSameView(told, next)) return;
    told = next;
    options.onView?.(next);
  }

  return {
    /** The range input that goes through the levels with keys. */
    input,

    /** Shows the middle price of another book, in the color of its direction while it rolls. */
    draw({ isQuiet, isRewritten }: DrawMode): void {
      const next = middleOf(options.asks[0], options.bids[0]);
      if (!priceElement?.isConnected) priceElement = find("middle");
      if (next === undefined) return;
      const before = price;
      price = next;
      if (!priceElement || (next === before && !isRewritten)) return;

      const text = options.format(next);
      if (isQuiet || isRewritten || before === undefined) return writeNumber(priceElement, text);
      const tint = next > before ? "var(--order-book-up)" : "var(--order-book-down)";
      rollTo(priceElement, { from: before, to: next, text, tint }, options);
    },

    /** Says what the marked order comes to, or how far the sides are apart. */
    show(order: BookOrder | null, reach: Reach | null): void {
      const gap = (options.asks[0]?.price ?? 0) - (options.bids[0]?.price ?? 0);
      const text = options.words(order, gap);
      tell(order, gap);
      if (!wordsElement?.isConnected) wordsElement = find("words");
      if (wordsElement && wordsElement.textContent !== text) wordsElement.textContent = text;
      root.toggleAttribute("data-ordering", order !== null);
      if (!input) return;
      input.value = String(valueOf(reach));
      if (input.getAttribute("aria-valuetext") !== text) input.setAttribute("aria-valuetext", text);
    },

    /** Ends a roll of the price that is still on its way. */
    destroy(): void {
      if (priceElement) stopNumberRoll(priceElement);
    },
  };
}

/** Where a mark is on the range input: asks above zero, bids below it. */
const valueOf = (reach: Reach | null): number => {
  if (!reach) return 0;
  return reach.side === "ask" ? reach.count : -reach.count;
};

/** Tells whether the middle price, the gap and the marked order are the same. */
const isSameView = (one: BookView, other: BookView): boolean =>
  one.middle === other.middle &&
  one.gap === other.gap &&
  one.order?.side === other.order?.side &&
  one.order?.amount === other.order?.amount &&
  one.order?.cost === other.order?.cost;
