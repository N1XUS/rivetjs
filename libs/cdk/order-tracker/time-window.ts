import { directionOf, pairValue, reducesMotion } from "../gestures/index.tsx";
import type { OrderParts } from "./parts.ts";
import { isSameText } from "./same-text.ts";
import type { AxisMark, WindowAxis } from "./types.ts";

const RESIZE = { stiffness: 170, damping: 26 };

/** Draws the window on its axis. It gets narrower, longer or moves on, and the marks under it change. */
export function createTimeWindow(parts: OrderParts, first: WindowAxis | null) {
  /** Looked up once per flight, not for every frame of it. */
  let bar: HTMLElement | null = null;
  let side = 1;
  const ends = pairValue([first?.from ?? 0, first?.to ?? 1], {
    precision: () => 0.003,
    pose: (from, to) => (bar ? [[bar, { clipPath: windowShape(from, to, side) }]] : []),
  });

  /** Hands the shape of the window back to the variables on the axis. */
  const clearStyles = (): void => void parts.get("window")?.style.removeProperty("clip-path");

  /** Lets both ends go to their new places, or puts them there when there was no window before. */
  const moveEnds = ({ from, to }: WindowAxis, before: WindowAxis | null): void => {
    bar = parts.get("window");
    if (!before) {
      ends.set(from, to);
      clearStyles();
    } else if (before.from !== from || before.to !== to) {
      ends.to([from, to], { ...RESIZE, onRest: clearStyles });
    }
  };

  /** Writes other marks under the axis. They fade in, unless the axis itself is new. */
  const writeMarks = (marks: readonly AxisMark[], before: WindowAxis | null): void => {
    const row = parts.get("marks");
    if (!row || (before && hasSameMarks(marks, before.marks))) return;
    row.replaceChildren(...marks.map((mark) => createMark(row.ownerDocument, mark)));
    if (!before || reducesMotion()) return;
    row.animate?.([{ opacity: 0 }, { opacity: 1 }], { duration: 200, easing: "ease-out" });
  };

  return {
    /** Shows another window, or none. */
    write(now: WindowAxis | null, before: WindowAxis | null): void {
      const axis = parts.get("axis");
      if (!axis) return;
      axis.toggleAttribute("data-none", !now);
      if (!now) return;
      axis.style.setProperty("--order-from", String(now.from));
      axis.style.setProperty("--order-to", String(now.to));
      side = directionOf(axis);
      moveEnds(now, before);
      writeMarks(now.marks, before);
    },

    /** Stops the motion and removes the styles it wrote. */
    destroy(): void {
      ends.stop();
      clearStyles();
    },
  };
}

/** Cuts the bar to a window. Never shorter than it is high, so a moment is a dot. The CSS of ui has the same sum: change both. */
function windowShape(from: number, to: number, side: number): string {
  const before = `min(${percent(from)}, 100% - var(--order-window, 28px))`;
  const after = `min(${percent(1 - to)}, ${percent(1 - from)} - var(--order-window, 28px))`;
  const [left, right] = side < 0 ? [after, before] : [before, after];
  return `inset(0px max(0px, ${right}) 0px max(0px, ${left}) round 999px)`;
}

/** Writes a part of the axis for CSS. */
const percent = (share: number): string => `${(share * 100).toFixed(3)}%`;

/** Tells whether the same times stand at the same places. */
const hasSameMarks = (marks: readonly AxisMark[], others: readonly AxisMark[]): boolean =>
  marks.length === others.length &&
  marks.every(({ at, text }, i) => at === others[i]!.at && isSameText(text, others[i]!.text));

/** Creates the element of one mark. */
function createMark(document: Document, { at, text }: AxisMark): HTMLElement {
  const mark = document.createElement("span");
  mark.style.setProperty("--at", String(at));
  mark.textContent = text;
  return mark;
}
