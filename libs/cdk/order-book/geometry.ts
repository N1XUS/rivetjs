import { clamp } from "../gestures/index.tsx";
import type { BookRow } from "./book.ts";
import type { Reach } from "./marking.ts";
import type { OrderBookOptions } from "./types.ts";

/** A mouse this far beside the ladder, in pixels, still marks a level. */
const BESIDE = 40;

/** The places in one ladder, made by `createGeometry`. */
export type Geometry = ReturnType<typeof createGeometry>;

/** Where the levels stand in the ladder, and which one is under a finger. */
export function createGeometry(ladder: HTMLElement | null, options: OrderBookOptions) {
  /** Measured at the first look and kept until the page scrolls or changes its size. */
  let box: DOMRect | undefined;

  /** How many rows each side has. */
  const countOf = (): number => options.levels ?? 6;

  return {
    countOf,

    /** The place of a level, in pixels from the top of the ladder. */
    topOf({ side, index }: BookRow): number {
      if (side === "ask") return (countOf() - 1 - index) * options.row;
      return countOf() * options.row + options.middle + index * options.row;
    },

    /** Finds how deep somebody points. `null` between the sides and beside the ladder. */
    reachAt({ clientX, clientY }: MouseEvent): Reach | null {
      if (!ladder) return null;
      box ??= ladder.getBoundingClientRect();
      if (clientX < box.left - BESIDE || clientX > box.right + BESIDE) return null;

      const y = clientY - box.top;
      const endOfAsks = countOf() * options.row;
      const startOfBids = endOfAsks + options.middle;
      /** Never less than the best level, and never more than there are rows. */
      const reach = (side: Reach["side"], count: number): Reach => ({
        side,
        count: clamp(count, 1, countOf()),
      });
      if (y < endOfAsks) return reach("ask", countOf() - Math.floor(y / options.row));
      if (y > startOfBids) return reach("bid", Math.floor((y - startOfBids) / options.row) + 1);
      return null;
    },

    /** Has the ladder measured again when somebody points the next time. */
    forgetBox(): void {
      box = undefined;
    },
  };
}
