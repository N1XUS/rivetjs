import { animatingBoxes, captureBoxes, playFlip } from "@rivetjs/cdk/flip";
import type { Box, FlipItem } from "@rivetjs/cdk/flip";

/** The rows of the list as they stand in the page now. */
const rowsOf = (list: HTMLElement): HTMLElement[] => [...list.children] as HTMLElement[];

/**
 * Brings the rows into another order and lets each travel from its old place to the new one. `reorder` has to write the new
 * order. A row that has just come has no old place and simply stands there.
 */
export function moveRows(list: HTMLElement, reorder: () => void): void {
  const rtl = getComputedStyle(list).direction === "rtl";
  // Rows on the way to their last place start from where they are now.
  const from = new Map<HTMLElement, Box>([
    ...captureBoxes(rowsOf(list), list, rtl),
    ...animatingBoxes(list, rtl),
  ]);
  reorder();
  // After the list has its new order, before the next paint.
  queueMicrotask(() => {
    for (const row of rowsOf(list)) row.style.transform = "";
    playFlip(list, travelsOf(from, captureBoxes(rowsOf(list), list, rtl)), { rtl });
  });
}

/** Pairs the old and the new place of every row that was there before. */
function travelsOf(from: Map<HTMLElement, Box>, to: Map<HTMLElement, Box>): FlipItem[] {
  return [...to].flatMap(([el, box]) => {
    const start = from.get(el);
    return start ? [{ el, from: start, to: box, base: "" }] : [];
  });
}
