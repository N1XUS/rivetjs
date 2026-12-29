// The mark under a finger or the mouse: it follows the hand along the items and stays on the one it is let go over. A press stays a press.
import { attachDrag, clamp, type Gesture } from "../gestures/index.tsx";
import { scaleOf } from "./look.ts";
import type { SelectionMark } from "./mark.ts";

export interface PullOptions {
  /** Read at every press. */
  readonly canPull: () => boolean;
  /** Selector of an item. A click on it has to choose it. */
  readonly items: string;
}

/** Not all items are to be seen: a finger moves the list then. */
export function isCut(list: HTMLElement): boolean {
  for (let element: HTMLElement | null = list; element && element !== list.ownerDocument.body; element = element.parentElement) {
    if (element.scrollWidth <= element.clientWidth + 1) continue;
    if (/auto|scroll/.test(getComputedStyle(element).overflowX)) return true;
  }
  return false;
}

/** `element` takes the press: the list, or a box around it. */
export function attachPull(element: HTMLElement, listOf: () => HTMLElement | null | undefined, mark: SelectionMark, { canPull, items }: PullOptions): Gesture {
  let places: ReturnType<SelectionMark["places"]> = [];
  let start = 0;
  let scale = 1;
  let over: (typeof places)[number] | undefined;
  const back = (): void => {
    mark.note();
    mark.go();
  };
  return attachDrag(element, {
    axis: "x",
    threshold: 5,
    canStart(event) {
      const item = (event.target as Element).closest<HTMLElement>(items);
      const list = listOf();
      if (!list || !item?.matches('[data-selected="true"]') || !list.contains(item) || !canPull() || isCut(list)) return false;
      places = mark.places();
      return places.length > 1 && places.some((place) => place.item === item);
    },
    onStart() {
      scale = scaleOf(listOf()!);
      places = mark.places();
      over = places.find((place) => place.item.matches('[data-selected="true"]'));
      if (!over || !mark.hold(null)) return void (over = undefined);
      start = (over.start + over.end) / 2;
    },
    onMove({ x }) {
      if (!over) return;
      const low = Math.min(...places.map((place) => place.start));
      const high = Math.max(...places.map((place) => place.end));
      const middle = clamp(start + x / scale, low, high);
      const far = (place: (typeof places)[number]): number => Math.abs((place.start + place.end) / 2 - middle);
      const next = places.reduce((best, place) => (far(place) < far(best) ? place : best));
      const width = next.end - next.start;
      const isOther = Math.abs(width - (over.end - over.start)) > 0.5;
      over = next;
      const from = clamp(middle - width / 2, low, high - width);
      mark.put(from, from + width, isOther);
    },
    onEnd({ isCancelled }) {
      const item = over?.item;
      over = undefined;
      if (!item) return;
      if (isCancelled || item.matches('[data-selected="true"]')) return back();
      item.click();
      // The app may have kept its choice.
      requestAnimationFrame(() => {
        if (!item.matches('[data-selected="true"]')) back();
      });
    },
  });
}
