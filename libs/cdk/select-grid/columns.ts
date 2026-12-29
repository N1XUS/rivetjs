import { clamp, reducesMotion } from "../gestures/index.tsx";
import { placedOf, scrollerOf } from "./items.ts";
import type { Point, SelectGridOptions } from "./types.ts";

const COLUMNS = "--select-grid-columns";
const FLIGHT = { duration: 320, easing: "cubic-bezier(0.32, 0.72, 0, 1)" };
/** Items this many pixels outside of the window still fly, so that none starts at its edge. */
const MARGIN = 60;

/** The number of columns, with the move of the items when it changes. */
export interface ColumnsController {
  /** Asks the app for another number. The item at `point` stays where it is. */
  set(next: number, point?: Point): void;
  /** Ends all moves and stops watching the grid. */
  destroy(): void;
}

/** The middle of an item from top to bottom, in pixels of the window. */
const middleOf = (box: DOMRect): number => box.top + box.height / 2;

/** Whether an item is in the window, or nearly. */
const isSeen = (box: DOMRect, height: number): boolean => box.bottom > -MARGIN && box.top < height + MARGIN;

/** Whether the point lies in this item. */
const hasPoint = (box: DOMRect, { x, y }: Point): boolean =>
  x >= box.left && x <= box.right && y >= box.top && y <= box.bottom;

/** The place in `items` of the one that stays where it is: under the fingers, else focused, else the first seen. */
function anchorOf(grid: HTMLElement, items: HTMLElement[], boxes: DOMRect[], point?: Point): number {
  /** Whether the one at this place is an item and no heading. */
  const isItem = (i: number): boolean => !items[i]!.hasAttribute("data-select-heading");
  const focused = items.indexOf(grid.ownerDocument.activeElement as HTMLElement);
  const isFocusSeen = focused >= 0 && isSeen(boxes[focused]!, grid.ownerDocument.defaultView!.innerHeight);
  if (!point && isFocusSeen) return focused;
  const held = point ? boxes.findIndex((box, i) => isItem(i) && hasPoint(box, point)) : -1;
  if (held >= 0) return held;
  return Math.max(
    0,
    boxes.findIndex((box, i) => isItem(i) && box.top >= 0),
  );
}

/** Lets an item come from its old place to its new one, in its old size at first. */
function fly(item: HTMLElement, was: DOMRect, is: DOMRect): Animation {
  const way = `translate(${was.left - is.left}px, ${was.top - is.top}px) scale(${was.width / is.width})`;
  return item.animate(
    [
      { transformOrigin: "0 0", transform: way },
      { transformOrigin: "0 0", transform: "none" },
    ],
    FLIGHT,
  );
}

/**
 * Watches the number of columns. Any change of it, from here or from the app, moves the items to their new
 * places, and the item in the middle of a pinch stays where it is.
 */
export function attachColumns(
  grid: HTMLElement,
  options: SelectGridOptions,
  feel: (ms: number) => void,
): ColumnsController {
  /** The point that stays in place at the next change. */
  let centre: Point | undefined;
  let shown = grid.style.getPropertyValue(COLUMNS);
  let flights: Animation[] = [];

  /** Ends all moves: the items jump to their places. */
  const land = (): void => {
    for (const flight of flights.splice(0)) flight.cancel();
  };

  /** Moves the items when the number of columns is another one than before. */
  const rearrange = (): void => {
    const next = grid.style.getPropertyValue(COLUMNS);
    if (next === shown) return;
    const point = centre;
    centre = undefined;
    const items = placedOf(grid);
    // Not painted yet: the old number goes back for a moment to see where everything was. Before anything is
    // measured: a layout with fewer rows would cut the scroll position.
    grid.style.setProperty(COLUMNS, shown);
    const scroller = scrollerOf(grid);
    const top = scroller.scrollTop;
    const before = items.map((item) => item.getBoundingClientRect());
    land();
    const anchor = anchorOf(grid, items, before, point);
    shown = next;
    grid.style.setProperty(COLUMNS, next);
    observer.takeRecords();
    const start = scroller.scrollTop;
    // A grid that shows its beginning goes on showing it.
    if (items[anchor] && (point || top))
      scroller.scrollTop =
        start + middleOf(items[anchor]!.getBoundingClientRect()) - middleOf(before[anchor]!);
    if (reducesMotion()) return;
    const height = grid.ownerDocument.defaultView!.innerHeight;
    const after = items.map((item) => item.getBoundingClientRect());
    flights = items.flatMap((item, i) => {
      const [was, is] = [before[i]!, after[i]!];
      const canFly = is.width && (isSeen(was, height) || isSeen(is, height));
      return canFly ? [fly(item, was, is)] : [];
    });
  };
  const observer = new MutationObserver(rearrange);
  observer.observe(grid, { attributes: true, attributeFilter: ["style"] });

  const self: ColumnsController = {
    set(next, point) {
      const columns = clamp(next, options.minColumns ?? 3, options.maxColumns ?? 6);
      if (columns === options.columns || options.isDisabled) return;
      centre = point;
      feel(10);
      options.onColumnsChange(columns);
    },
    destroy() {
      observer.disconnect();
      land();
    },
  };
  return self;
}
