import { clamp, ownPart, tick } from "../gestures/index.tsx";
import { createFingers } from "./fingers.ts";
import { createPicture, KIND } from "./picture.ts";
import { createPlotBox } from "./plot-box.ts";
import type { ScrubChartController, ScrubChartOptions, ScrubReading } from "./types.ts";

/** The keys that move a range input. */
const STEPS = /^(Arrow|Home$|End$|Page)/;

const controllers = new WeakMap<HTMLElement, ScrubChartController>();

/** Tells whether two readings show the same points. */
const isSameReading = (one: ScrubReading | null, other: ScrubReading | null): boolean =>
  one?.index === other?.index && one?.from === other?.from;

/** Makes a reading of two points in any order. The same point twice is one point. */
const readingOf = (one: number, other: number): ScrubReading =>
  one === other ? { index: one } : { index: Math.max(one, other), from: Math.min(one, other) };

/** Lets a line be read with a finger, two fingers, a mouse or keys. Its parts are listed in CLAUDE.md. */
export function attachScrubChart(root: HTMLElement, options: ScrubChartOptions): ScrubChartController {
  const existing = controllers.get(root);
  if (existing) return existing;

  const plot = ownPart(root, KIND, "[data-scrub-plot]");
  if (!plot) throw new Error("attachScrubChart: the root needs [data-scrub-plot]");
  const { ownerDocument: document } = root;
  // Without one there are no keys, and everything else works.
  const input =
    ownPart<HTMLInputElement>(root, KIND, "[data-scrub-input]") ?? document.createElement("input");
  const box = createPlotBox(plot, options);
  const picture = createPicture(root, box, options);
  let reading: ScrubReading | null = null;
  /** The point that Shift and the keys compare with. */
  let anchor: number | undefined;

  /** The last point of the line, `-1` when there is none. */
  const lastIndex = (): number => options.points.length - 1;

  /** Has the range input stand on a point and say it. */
  function describe(next: ScrubReading): void {
    input.value = String(next.index);
    input.setAttribute("aria-valuetext", options.valueText(next));
  }

  /** Shows another reading, or with `null` the whole line, and tells the app. */
  function show(next: ScrubReading | null): void {
    if (lastIndex() < 0 || isSameReading(next, reading)) return;
    const before = reading;
    reading = next;
    if (next) picture.show(next, before);
    else picture.clear();
    describe(next ?? { index: lastIndex() });
    options.onScrub?.(next);
  }

  /** Reads the point under a mouse without its button. Only a mouse can be over something without touching it. */
  function hover(event: PointerEvent): void {
    if (event.pointerType !== "mouse" || fingers.isDown()) return;
    if (!reading) box.forget();
    if (event.type === "pointerleave" || !box.contains(event)) return show(null);
    anchor = undefined;
    show({ index: box.nearest(event.clientX) });
  }

  const fingers = createFingers(plot, {
    hasPoints: () => options.points.length > 0,
    // A mouse needs no ring for that.
    takeFocus: () => input.focus({ preventScroll: true, focusVisible: false } as FocusOptions),
    begin() {
      anchor = undefined;
      box.forget();
      document.getSelection()?.removeAllRanges();
    },
    read(x, otherX, isMouse) {
      if (lastIndex() < 0) return;
      const index = box.nearest(x);
      const next = readingOf(index, otherX === undefined ? index : box.nearest(otherX));
      if (!isMouse && !options.isSilent && !isSameReading(next, reading)) tick(4);
      show(next);
    },
    end(event) {
      if (event.type === "pointerup" && event.pointerType === "mouse") hover(event);
      else show(null);
    },
  });

  /** Ends a reading, whoever reads. */
  function cancel(): void {
    fingers.dropAll();
    show(null);
  }

  const view = document.defaultView!;
  plot.addEventListener("pointermove", hover);
  plot.addEventListener("pointerleave", hover);
  view.addEventListener("scroll", box.forget, { capture: true, passive: true });
  view.addEventListener("resize", box.forget);

  const controller: ScrubChartController = {
    get reading() {
      return reading;
    },
    press: fingers.press,
    hover,
    cancel,
    key(event) {
      if (event.key === "Escape" && reading) {
        event.preventDefault();
        anchor = undefined;
        show(null);
      } else if (STEPS.test(event.key)) {
        anchor = event.shiftKey ? (anchor ?? reading?.index ?? lastIndex()) : undefined;
      }
    },
    input() {
      const index = clamp(Math.round(input.valueAsNumber) || 0, 0, lastIndex());
      box.forget();
      show(readingOf(index, anchor ?? index));
      // The value of the input is the point that moves. It may be the earlier one.
      if (anchor !== undefined) input.value = String(index);
    },
    blur() {
      anchor = undefined;
      if (!fingers.isDown()) show(null);
    },
    refresh() {
      box.forget();
      input.max = String(Math.max(0, lastIndex()));
      if (reading) show(null);
      else if (lastIndex() >= 0) describe({ index: lastIndex() });
    },
    destroy() {
      cancel();
      fingers.destroy();
      plot.removeEventListener("pointermove", hover);
      plot.removeEventListener("pointerleave", hover);
      view.removeEventListener("scroll", box.forget, { capture: true });
      view.removeEventListener("resize", box.forget);
      controllers.delete(root);
    },
  };
  controllers.set(root, controller);
  return controller;
}
