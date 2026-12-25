// Rows of pictures as on a television. The row slides so that the focused picture stands in the middle, the picture leans before it is
// left, and the one that is opened grows out of its place. Which one is focused or open is the app's.
//   [data-tv-shelves]                positioned, cuts what is over its edge
//     [data-tv-row] > [data-tv-item]
//     [data-tv-full]                 fills the shelves; the opened picture
import { clamp, springValue } from "../gestures/index.tsx";
import type { TvDirection } from "./pad.ts";

export interface TvPlace {
  row: number;
  column: number;
}

export interface TvShelvesOptions {
  readonly place: TvPlace;
  readonly isOpen: boolean;
  /** The opened picture is back in its place. */
  onClosed?: () => void;
}

export interface TvShelvesController {
  /** Where a step leads: to the picture that is seen above or below, not the one with the same number. */
  next(direction: TvDirection, steps: number): TvPlace;
  /** The focused picture gives way a little, -1 to 1 on both axes. */
  lean(x: number, y: number): void;
  /** The place, or what is open, changed. */
  refresh(): void;
  destroy(): void;
}

const controllers = new WeakMap<HTMLElement, TvShelvesController>();
const mix = (a: number, b: number, share: number): number => a + (b - a) * share;

export function attachTvShelves(root: HTMLElement, options: TvShelvesOptions): TvShelvesController {
  const existing = controllers.get(root);
  if (existing) return existing;
  const rows = (): HTMLElement[] => [...root.querySelectorAll<HTMLElement>("[data-tv-row]")];
  const itemsOf = (row: HTMLElement | undefined): HTMLElement[] => [...(row?.querySelectorAll<HTMLElement>("[data-tv-item]") ?? [])];
  const itemAt = ({ row, column }: TvPlace): HTMLElement | undefined => itemsOf(rows()[row])[column];
  const full = root.querySelector<HTMLElement>("[data-tv-full]");
  let isOpen = options.isOpen;
  let place = options.place;
  let leaning: HTMLElement | undefined;

  const slides = new Map<HTMLElement, ReturnType<typeof springValue>>();
  const slideOf = (row: HTMLElement): ReturnType<typeof springValue> => {
    let slide = slides.get(row);
    if (!slide) slides.set(row, (slide = springValue(0, { pose: (x) => [[row, { transform: `translateX(${x.toFixed(2)}px)` }]] })));
    return slide;
  };
  /** How far the row has to go for a picture in the middle, never past its ends. */
  const goalOf = (row: HTMLElement, item: HTMLElement): number => {
    const start = row.offsetLeft;
    const wide = root.clientWidth;
    const items = itemsOf(row);
    const last = items.at(-1)!;
    const isRtl = getComputedStyle(row).direction === "rtl";
    const middle = wide / 2 - start - item.offsetLeft - item.offsetWidth / 2;
    if (isRtl) return clamp(middle, 0, Math.max(0, -(last.offsetLeft + start) + (wide - start - row.offsetWidth)));
    return clamp(middle, Math.min(0, wide - 2 * start - last.offsetLeft - last.offsetWidth), 0);
  };
  const show = (isQuick: boolean): void => {
    const row = rows()[place.row];
    const item = itemAt(place);
    if (row && item) slideOf(row).to(goalOf(row, item), isQuick ? { stiffness: 420, damping: 40 } : { stiffness: 260, damping: 30 });
  };

  /* The opened picture: its own size all the time, scaled and cut to its place on the shelf. */
  let home = { x: 0, y: 0, width: 96, height: 56, radius: 8 };
  let size = { width: 1, height: 1 };
  const measure = (): void => {
    const item = itemAt(place);
    if (!item) return;
    const [box, frame] = [item.getBoundingClientRect(), root.getBoundingClientRect()];
    home = {
      x: box.left - frame.left,
      y: box.top - frame.top,
      width: box.width,
      height: box.height,
      radius: parseFloat(getComputedStyle(item).borderTopLeftRadius) || 0,
    };
    size = { width: frame.width || 1, height: frame.height || 1 };
  };
  const grown = springValue(isOpen ? 1 : 0, {
    precision: 0.003,
    isTogether: true,
    pose(share) {
      if (!full) return [];
      const [wide, high] = [mix(home.width, size.width, share), mix(home.height, size.height, share)];
      // As large as it has to be to fill that place, the rest is cut.
      const scale = Math.max(wide / size.width, high / size.height);
      const [cutX, cutY] = [Math.max(0, (size.width - wide / scale) / 2), Math.max(0, (size.height - high / scale) / 2)];
      const [x, y] = [mix(home.x, 0, share) - cutX * scale, mix(home.y, 0, share) - cutY * scale];
      return [
        [
          full,
          {
            transform: `translate(${x.toFixed(2)}px, ${y.toFixed(2)}px) scale(${scale.toFixed(4)})`,
            clipPath: `inset(${cutY.toFixed(2)}px ${cutX.toFixed(2)}px round ${(Math.max(0, mix(home.radius, 0, share)) / scale).toFixed(2)}px)`,
            visibility: share > 0.001 || isOpen ? "visible" : "hidden",
          },
        ],
      ];
    },
  });
  const open = (next: boolean): void => {
    isOpen = next;
    // On its way back it already knows its place.
    if (!grown.isMoving) measure();
    const item = itemAt(place);
    if (next && item) item.style.visibility = "hidden";
    grown.to(next ? 1 : 0, {
      ...(next ? { stiffness: 280, damping: 30 } : { stiffness: 360, damping: 36 }),
      onRest() {
        if (isOpen) return;
        for (const row of rows()) for (const each of itemsOf(row)) each.style.visibility = "";
        options.onClosed?.();
      },
    });
  };

  const watch =
    typeof ResizeObserver === "function"
      ? new ResizeObserver(() => {
          if (!leaning) show(true);
        })
      : undefined;
  // A picture that was wide open from the start knows its place only now.
  if (isOpen) measure();
  for (const [i, row] of rows().entries()) {
    const item = itemAt({ row: i, column: i === place.row ? place.column : 0 });
    if (item) slideOf(row).set(i === place.row ? goalOf(row, item) : 0);
  }
  watch?.observe(root);

  const self: TvShelvesController = {
    next(direction, steps) {
      const all = rows();
      const { row, column } = options.place;
      if (direction === "left" || direction === "right") {
        // Left is left, also where rows are read from the right.
        const isRtl = getComputedStyle(root).direction === "rtl";
        const way = (direction === "right") === !isRtl ? 1 : -1;
        return { row, column: clamp(column + way * steps, 0, Math.max(0, itemsOf(all[row]).length - 1)) };
      }
      const to = clamp(row + (direction === "down" ? 1 : -1), 0, all.length - 1);
      const from = itemAt({ row, column })?.getBoundingClientRect();
      if (to === row || !from) return { row, column };
      const middle = from.left + from.width / 2;
      const far = itemsOf(all[to]).map((item) => {
        const box = item.getBoundingClientRect();
        return Math.abs(box.left + box.width / 2 - middle);
      });
      return { row: to, column: Math.max(0, far.indexOf(Math.min(...far))) };
    },
    lean(x, y) {
      const item = isOpen ? undefined : itemAt(options.place);
      if (leaning && leaning !== item) for (const name of ["--tv-lean-x", "--tv-lean-y"]) leaning.style.removeProperty(name);
      leaning?.toggleAttribute("data-leaning", false);
      leaning = x || y ? item : undefined;
      if (!item) return;
      item.toggleAttribute("data-leaning", !!leaning);
      item.style.setProperty("--tv-lean-x", `${(x * 9).toFixed(1)}px`);
      item.style.setProperty("--tv-lean-y", `${(y * 6).toFixed(1)}px`);
    },
    refresh() {
      const next = options.place;
      if (next.row !== place.row || next.column !== place.column) {
        const isFar = next.row === place.row && Math.abs(next.column - place.column) > 1;
        self.lean(0, 0);
        place = next;
        show(isFar);
      }
      if (options.isOpen !== isOpen) open(options.isOpen);
    },
    destroy() {
      watch?.disconnect();
      grown.stop();
      for (const slide of slides.values()) slide.stop();
      controllers.delete(root);
    },
  };
  controllers.set(root, self);
  return self;
}
