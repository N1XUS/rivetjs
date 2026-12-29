import { reducesMotion } from "../gestures/index.tsx";
import { drawPicture, LINE, lineBetween, linePicture, type LinePicture } from "./line.ts";

/** How long the line takes to its new picture, in milliseconds. */
const LINE_WAY = 320;

/** The elements a line is drawn into. Both may be missing. */
export interface LineElements {
  /** The path in the drawing. */
  path: SVGPathElement | null;
  /** The dot on the newest price. */
  dot: HTMLElement | null;
}

/** The small line of one row. It lives on when a list makes the row anew. */
export interface RowLine {
  /** Takes the elements of a row that was made anew, or `null` for those that are missing. */
  setElements(elements: LineElements): void;
  /** Draws the picture that is seen now. */
  draw(): void;
  /** Takes a new price: a point of its own after `every` milliseconds, else the last point moves. */
  add(price: number, every: number, isQuiet: boolean): void;
  /** One frame on the way to the newest prices. Returns whether it goes on. */
  step(now: number): boolean;
}

/** Creates the line from the prices of before, the newest last. */
export function createRowLine(history: readonly number[]): RowLine {
  const prices = [...history];
  let elements: LineElements = { path: null, dot: null };
  let seen = linePicture(prices);
  /** What it comes from while it changes, and since when. */
  let from: LinePicture | undefined;
  let began = 0;
  let lastPointAt = performance.now();

  /** Draws the picture that is seen now. */
  const draw = (): void => {
    if (!elements.path) return;
    const { path, y } = drawPicture(seen);
    elements.path.setAttribute("d", path);
    if (elements.dot) elements.dot.style.transform = `translateY(${y}px)`;
  };
  /** Bends into the new picture from the one that is seen: older points move to the new range, the end goes to the new price. */
  const bend = (hasNewPoint: boolean, isQuiet: boolean): void => {
    if (isQuiet || !elements.path || reducesMotion()) {
      from = undefined;
      seen = linePicture(prices);
      return draw();
    }
    from = seen;
    began = performance.now();
    if (!hasNewPoint) return;
    const points = [...seen.points, seen.points.at(-1)!].slice(-LINE.points - 1);
    from = { ...seen, points, shift: Math.min(seen.shift + LINE.step, 2 * LINE.step) };
  };
  const line: RowLine = {
    setElements(next) {
      elements = next;
    },
    draw,
    add(price, every, isQuiet) {
      const now = performance.now();
      const hasNewPoint = now - lastPointAt >= every;
      if (hasNewPoint) {
        lastPointAt = now;
        prices.push(price);
        if (prices.length > LINE.points) prices.shift();
      } else prices[prices.length - 1] = price;
      bend(hasNewPoint, isQuiet);
    },
    step(now) {
      if (!from) return false;
      const share = Math.min(1, Math.max(0, now - began) / LINE_WAY);
      const target = linePicture(prices);
      seen = share < 1 ? lineBetween(from, target, 1 - (1 - share) ** 3) : target;
      draw();
      if (share < 1) return true;
      from = undefined;
      return false;
    },
  };
  return line;
}
