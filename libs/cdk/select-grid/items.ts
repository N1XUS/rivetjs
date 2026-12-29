import type { Point } from "./types.ts";

const ITEM = "[data-select-item]:not(:disabled)";

/** All items that can be selected, in their order. */
export const itemsOf = (grid: HTMLElement): HTMLElement[] => [...grid.querySelectorAll<HTMLElement>(ITEM)];

/** Everything that has a place in the grid: what cannot be selected moves too. */
export const placedOf = (grid: HTMLElement): HTMLElement[] => [
  ...grid.querySelectorAll<HTMLElement>("[data-select-item], [data-select-heading]"),
];

/** The item that an event happened in, `undefined` when it cannot be selected. */
export const itemOf = (target: EventTarget | null): HTMLElement | undefined =>
  (target instanceof Element && target.closest<HTMLElement>(ITEM)) || undefined;

/** The key of an item, by which the selection knows it. */
export const keyOf = (item: HTMLElement): string => item.dataset.key ?? "";

/** The element that scrolls the grid, as a rule the page. */
export function scrollerOf(grid: HTMLElement): HTMLElement {
  for (let element: HTMLElement | null = grid; element; element = element.parentElement) {
    const isScroller = /auto|scroll/.test(getComputedStyle(element).overflowY);
    if (isScroller && element.scrollHeight > element.clientHeight) return element;
  }
  return (grid.ownerDocument.scrollingElement as HTMLElement | null) ?? grid.ownerDocument.documentElement;
}

/** Where an item stands in the grid, also while it is on its way there. */
function standOf(grid: HTMLElement, item: HTMLElement): Point {
  let [x, y] = [item.offsetWidth / 2, 0];
  let each: HTMLElement | null = item;
  while (each && each !== grid && grid.contains(each)) {
    x += each.offsetLeft;
    y += each.offsetTop;
    each = each.offsetParent as HTMLElement | null;
  }
  return { x, y };
}

/** An item in the next row, with the place it has in the grid. */
interface Neighbour extends Point {
  /** The item itself, which gets the focus. */
  item: HTMLElement;
}

/** The item over or under the one at `at`: the nearest in the next row, whatever stands between the rows. */
export function nextRow(
  grid: HTMLElement,
  items: HTMLElement[],
  at: number,
  way: 1 | -1,
): HTMLElement | undefined {
  const here = standOf(grid, items[at]!);
  let best: Neighbour | undefined;
  for (let i = at + way; items[i]; i += way) {
    const { x, y } = standOf(grid, items[i]!);
    const isFurther = (y - here.y) * way > 1;
    if (!isFurther) continue;
    if (best && Math.abs(y - best.y) > 1) break;
    if (!best || Math.abs(x - here.x) < Math.abs(best.x - here.x)) best = { item: items[i]!, x, y };
  }
  return best?.item;
}
