// Rows of pictures as on a television. The row slides so that the focused picture stands in the middle, the picture leans before it is
// left, and the one that is opened grows out of its place. Which one is focused or open is the app's.
import { clamp } from "../gestures/index.tsx";
import { createOpenedPicture } from "./opened-picture.ts";
import type { TvDirection } from "./pad.ts";
import { createRowSlides } from "./row-slides.ts";
import { itemAt, itemsIn, rowsIn, type TvPlace } from "./shelf-parts.ts";

export type { TvPlace };

/** What the shelves ask their component for. */
export interface TvShelvesOptions {
  /** The focused picture, as the app says. */
  readonly place: TvPlace;
  /** Whether the focused picture fills the shelves. */
  readonly isOpen: boolean;
  /** Called when the opened picture is back in its place. */
  onClosed?: () => void;
}

/** What a component does with its shelves. */
export interface TvShelvesController {
  /** Where a step leads: to the picture that is seen above or below, not the one with the same number. */
  next(direction: TvDirection, steps: number): TvPlace;
  /** The focused picture gives way a little, -1 to 1 on both axes. */
  lean(x: number, y: number): void;
  /** Reads the options again: the place, what is open, or the rows changed. */
  refresh(): void;
  /** Stops everything and lets go of the rows. */
  destroy(): void;
}

const controllers = new WeakMap<HTMLElement, TvShelvesController>();

/** Moves rows of pictures. `root` holds `[data-tv-row] > [data-tv-item]` and `[data-tv-full]`, the opened picture. */
export function attachTvShelves(root: HTMLElement, options: TvShelvesOptions): TvShelvesController {
  const existing = controllers.get(root);
  if (existing) return existing;
  let { place } = options;
  let leaning: HTMLElement | undefined;
  const picture = createOpenedPicture(root, {
    isOpen: options.isOpen,
    place,
    onClosed: () => options.onClosed?.(),
  });
  const slides = createRowSlides(root, place);
  const watch =
    typeof ResizeObserver === "function"
      ? new ResizeObserver(() => {
          if (!leaning) slides.show(place, true);
        })
      : undefined;
  watch?.observe(root);

  const self: TvShelvesController = {
    next(direction, steps) {
      if (direction === "left" || direction === "right")
        return stepAcross(root, options.place, direction, steps);
      return stepBetween(root, options.place, direction);
    },
    lean(x, y) {
      const item = picture.isOpen() ? undefined : itemAt(root, options.place);
      if (leaning && leaning !== item) {
        leaning.style.removeProperty("--tv-lean-x");
        leaning.style.removeProperty("--tv-lean-y");
      }
      leaning?.toggleAttribute("data-leaning", false);
      leaning = x || y ? item : undefined;
      if (!item) return;
      item.toggleAttribute("data-leaning", !!leaning);
      item.style.setProperty("--tv-lean-x", `${(x * 9).toFixed(1)}px`);
      item.style.setProperty("--tv-lean-y", `${(y * 6).toFixed(1)}px`);
    },
    refresh() {
      const next = options.place;
      slides.dropRemoved();
      if (next.row !== place.row || next.column !== place.column) {
        const isFar = next.row === place.row && Math.abs(next.column - place.column) > 1;
        self.lean(0, 0);
        place = next;
        // Nobody sees the row behind an open picture, and a picture that goes back has to find its place standing still.
        if (picture.isOpen()) slides.jump(place);
        else slides.show(place, isFar);
      } else if (slides.isStale(place)) slides.show(place, true);
      if (options.isOpen !== picture.isOpen()) picture.toggle(options.isOpen, place);
    },
    destroy() {
      watch?.disconnect();
      picture.stop();
      slides.stop();
      controllers.delete(root);
    },
  };
  controllers.set(root, self);
  return self;
}

/** Steps along a row. Left is left, also where rows are read from the right. */
const stepAcross = (
  root: HTMLElement,
  place: TvPlace,
  direction: "left" | "right",
  steps: number,
): TvPlace => {
  const isRtl = getComputedStyle(root).direction === "rtl";
  const isForward = (direction === "right") === !isRtl;
  const last = Math.max(0, itemsIn(rowsIn(root)[place.row]).length - 1);
  return { row: place.row, column: clamp(place.column + (isForward ? steps : -steps), 0, last) };
};

/** Steps to the picture that is seen above or below: the one whose middle is nearest. */
const stepBetween = (root: HTMLElement, place: TvPlace, direction: "up" | "down"): TvPlace => {
  const rows = rowsIn(root);
  const row = clamp(place.row + (direction === "down" ? 1 : -1), 0, rows.length - 1);
  const from = itemAt(root, place)?.getBoundingClientRect();
  if (row === place.row || !from) return { row: place.row, column: place.column };
  const middle = from.left + from.width / 2;
  const far = itemsIn(rows[row]).map((item) => {
    const box = item.getBoundingClientRect();
    return Math.abs(box.left + box.width / 2 - middle);
  });
  return { row, column: Math.max(0, far.indexOf(Math.min(...far))) };
};
