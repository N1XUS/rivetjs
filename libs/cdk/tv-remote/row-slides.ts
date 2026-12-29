import { clamp, springValue, type SpringValue } from "../gestures/index.tsx";
import { itemAt, itemsIn, rowsIn, type TvPlace } from "./shelf-parts.ts";

/** The rows on their way to the side, so that the focused picture stands in the middle. */
export interface RowSlides {
  /** Slides a row until the picture at a place is in the middle. */
  show(place: TvPlace, isQuick: boolean): void;
  /** Puts a row there at once, while an open picture covers it. */
  jump(place: TvPlace): void;
  /** Whether other rows have put another picture there, or put it elsewhere. */
  isStale(place: TvPlace): boolean;
  /** Lets go of rows that are not on the page any more. */
  dropRemoved(): void;
  /** Stops all rows where they are. */
  stop(): void;
}

/** Starts with the rows as the server has drawn them. */
export function createRowSlides(root: HTMLElement, first: TvPlace): RowSlides {
  const slides = new Map<HTMLElement, SpringValue>();
  /** The picture that was brought to the middle, and where it stood in its row. */
  let shown = readPlace(root, first);
  /** The spring of a row, made when it is needed first. */
  const slideOf = (row: HTMLElement): SpringValue => {
    const existing = slides.get(row);
    if (existing) return existing;
    const slide = springValue(0, { pose: (x) => [[row, { transform: `translateX(${x.toFixed(2)}px)` }]] });
    slides.set(row, slide);
    return slide;
  };

  for (const [i, row] of rowsIn(root).entries()) {
    const isFocused = i === first.row;
    const item = itemsIn(row)[isFocused ? first.column : 0];
    if (item) slideOf(row).set(isFocused ? middleOf(root, row, item) : 0);
  }

  /** Remembers the picture at a place. Returns its row and how far that has to go, nothing without a picture. */
  const aim = (place: TvPlace): { slide: SpringValue; goal: number } | undefined => {
    const row = rowsIn(root)[place.row];
    shown = readPlace(root, place);
    return row && shown.item && { slide: slideOf(row), goal: middleOf(root, row, shown.item) };
  };

  const self: RowSlides = {
    show(place, isQuick) {
      const way = aim(place);
      const spring = isQuick ? { stiffness: 420, damping: 40 } : { stiffness: 260, damping: 30 };
      way?.slide.to(way.goal, spring);
    },
    jump(place) {
      const way = aim(place);
      way?.slide.set(way.goal);
    },
    isStale(place) {
      const now = readPlace(root, place);
      return now.item !== shown.item || now.left !== shown.left;
    },
    dropRemoved() {
      for (const [row, slide] of slides) {
        if (root.contains(row)) continue;
        slide.stop();
        slides.delete(row);
      }
    },
    stop() {
      for (const slide of slides.values()) slide.stop();
    },
  };
  return self;
}

/** The picture at a place, and where it stands in its row. */
const readPlace = (root: HTMLElement, place: TvPlace) => {
  const item = itemAt(root, place);
  return { item, left: item?.offsetLeft };
};

/** How far a row has to go for a picture in the middle, never past its ends. The stylesheet does the same sum for the server. */
const middleOf = (root: HTMLElement, row: HTMLElement, item: HTMLElement): number => {
  const start = row.offsetLeft;
  const wide = root.clientWidth;
  const last = itemsIn(row).at(-1)!;
  const middle = wide / 2 - start - item.offsetLeft - item.offsetWidth / 2;
  if (getComputedStyle(row).direction === "rtl") {
    return clamp(middle, 0, Math.max(0, -(last.offsetLeft + start) + (wide - start - row.offsetWidth)));
  }
  return clamp(middle, Math.min(0, wide - 2 * start - last.offsetLeft - last.offsetWidth), 0);
};
