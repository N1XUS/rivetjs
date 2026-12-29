import { cloneWithoutIds, ownPart, ownParts } from "../gestures/index.tsx";
import type { PlotBox } from "./plot-box.ts";
import type { ScrubChartOptions, ScrubReading } from "./types.ts";

export const KIND = "[data-scrub-chart]";
/** Points this far apart in pixels: the mark glides from one to the next instead of jumping. */
const SPARSE = 12;

/** Puts something at a place, in pixels from the left and from the top. */
const place = (element: HTMLElement, x: number, y: number): void => {
  element.style.transform = `translate3d(${x}px, ${y}px, 0)`;
};

/** Shows a reading in the plot: hairlines and dots, and the part of the line that is read. */
export function createPicture(root: HTMLElement, box: PlotBox, options: ScrubChartOptions) {
  const outer = ownPart<HTMLElement>(root, KIND, "[data-scrub-range]");
  const inner = outer?.firstElementChild as HTMLElement | undefined;
  const copy = inner?.firstElementChild as HTMLElement | undefined;

  /** Puts a copy of the drawing behind the windows. */
  function copyDrawing(): void {
    const drawing = ownPart(root, KIND, "[data-scrub-line]");
    if (drawing) copy?.replaceChildren(cloneWithoutIds(drawing));
  }

  /** Moves the windows so that the copy is seen from `start` to `end`, in pixels. */
  function openWindows(start: number, end: number, width: number): void {
    if (!copy) return;
    // One whose right edge is at `end`, in it one whose left edge is at `start`, and the drawing back in its place.
    place(outer!, end - width, 0);
    place(inner!, start - end + width, 0);
    place(copy, -start, 0);
  }

  /** Moves hairlines and dots to the points that are read. */
  function moveMarks({ index, from = 0 }: ScrubReading): void {
    const { width, height } = box.measure();
    const { points } = options;
    const [first, last] = [points[from]!, points[index]!];
    for (const mark of ownParts(root, KIND, "[data-scrub-mark]")) {
      const point = mark.dataset.scrubMark === "from" ? first : last;
      place(mark, point.x * width, 0);
      const dot = mark.querySelector<HTMLElement>("[data-scrub-dot]");
      if (dot) place(dot, 0, point.y * height);
    }
  }

  /** Tells whether the marks glide: not on the way in, and not when the second one appears. */
  function isGliding(next: ScrubReading, before: ScrubReading | null): boolean {
    if (!before || (before.from === undefined) !== (next.from === undefined)) return false;
    return box.measure().width / Math.max(1, options.points.length - 1) >= SPARSE;
  }

  return {
    /** Shows another reading. `before` is the one on show, `null` when reading begins. */
    show(next: ScrubReading, before: ScrubReading | null): void {
      if (!before) copyDrawing();
      root.toggleAttribute("data-gliding", isGliding(next, before));
      const { width } = box.measure();
      const { points } = options;
      const start = next.from === undefined ? 0 : points[next.from]!.x * width;
      openWindows(start, points[next.index]!.x * width, width);
      moveMarks(next);
      root.setAttribute("data-reading", next.from === undefined ? "point" : "range");
    },

    /** Shows the whole line again, without marks. */
    clear(): void {
      root.removeAttribute("data-reading");
      root.removeAttribute("data-gliding");
      copy?.replaceChildren();
    },
  };
}
