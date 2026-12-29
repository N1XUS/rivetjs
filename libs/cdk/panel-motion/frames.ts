// An opening with round corners that changes its size, and nothing in it is drawn again for it. `clip-path` would do it in one line, but
// Safari redraws the whole panel for every step of that, on the main thread, and the panel stands still while the page is busy.
//
// Four boxes as big as the panel, one inside the other. Each is pushed in from one corner and cuts with that corner; the box inside them is
// pushed back by the same way, so the panel stands still. Only transforms: every browser leaves them to its compositor.
//
// The boxes are around the panel from the start, because putting an element into another one takes its focus and its scroll position away.
// At rest they are plain blocks without a size: the panel lies in the container it was positioned in.
import type { Box } from "./types.ts";

/** Pixels cut off on each side. */
export interface Cut {
  top: number;
  right: number;
  bottom: number;
  left: number;
}

export type Styled = [HTMLElement, Record<string, string | number>];

/** Where a positioned panel lies in its container, without what moves it. */
export interface Lie extends Box {
  readonly containerWidth: number;
  readonly containerHeight: number;
}

export interface Frames {
  /** The outermost box: layers of a panel go before or after it. */
  readonly outer: HTMLElement;
  /** Where the panel lies. Not while it is cut. */
  lie(): Lie;
  /** Cuts from now on: with the corners of `box`, at most by `cut`. */
  place(box: Box, cut: Cut, radius: string): void;
  /** The boxes that have to move for a cut, and the panel, moved by `x` and `y` together with its opening. */
  pose(cut: Cut, x: number, y: number): Styled[];
  /** No cut any more. */
  off(): void;
  remove(): void;
}

const known = new WeakMap<HTMLElement, Frames>();
/** The boxes around a panel, made when they are missing. `isNew`: nothing in it can be scrolled yet, and nobody has to look (that costs a layout). */
export const framesOf = (panel: HTMLElement, isNew = false): Frames => known.get(panel) ?? wrap(panel, isNew);

const move = (x: number, y: number): Record<string, string> => ({ transform: `translate(${x.toFixed(2)}px, ${y.toFixed(2)}px)` });
/** Top left, top right, bottom right, bottom left. */
const CORNERS: readonly ((cut: Cut) => readonly [number, number])[] = [
  ({ left, top }) => [left, top],
  ({ right, top }) => [-right, top],
  ({ right, bottom }) => [-right, -bottom],
  ({ left, bottom }) => [left, -bottom],
];

/** Puts `panel` into `inner`. What is in it keeps focus and scroll position. */
function moveInto(inner: HTMLElement, panel: HTMLElement, isNew: boolean): void {
  const focused = panel.ownerDocument.activeElement as HTMLElement | null;
  const scrolled = (isNew ? [] : [panel, ...panel.querySelectorAll("*")]).flatMap((element): [Element, number, number][] =>
    element.scrollTop || element.scrollLeft ? [[element, element.scrollLeft, element.scrollTop]] : [],
  );
  inner.append(panel);
  for (const [element, left, top] of scrolled) element.scrollTo({ left, top, behavior: "instant" });
  if (focused && panel.contains(focused) && panel.ownerDocument.activeElement !== focused) focused.focus({ preventScroll: true });
}

function wrap(panel: HTMLElement, isNew: boolean): Frames {
  const boxes = Array.from({ length: 5 }, () => panel.ownerDocument.createElement("div"));
  const [outer, inner] = [boxes[0]!, boxes[4]!];
  // For who looks for the container of the panel (`getContainingBlock` of the positioning).
  for (const box of boxes) box.setAttribute("data-panel-frame", "");
  panel.before(outer);
  for (let i = 1; i < 5; i++) boxes[i - 1]!.append(boxes[i]!);
  moveInto(inner, panel, isNew);
  /** The boxes that cut anything. */
  let cutting: number[] = [];

  const self: Frames = {
    outer,
    lie() {
      const style = getComputedStyle(panel);
      const size = (exact: number, whole: number): number => (Math.abs(exact - whole) < 1 ? exact : whole);
      const width = size(parseFloat(style.width), panel.offsetWidth);
      const height = size(parseFloat(style.height), panel.offsetHeight);
      const at = (value: string, margin: string): number => (parseFloat(value) || 0) + (parseFloat(margin) || 0);
      const left = at(style.left, style.marginLeft);
      const top = at(style.top, style.marginTop);
      const containerWidth = left + width + at(style.right, style.marginRight);
      return { left, top, width, height, containerWidth, containerHeight: top + height + at(style.bottom, style.marginBottom) };
    },
    place(box, cut, radius) {
      self.off();
      const { containerWidth, containerHeight } = self.lie();
      const { zIndex } = getComputedStyle(panel);
      // A corner that is not pushed in cuts nothing, and boxes that go the same way cut the same. `|| 0`: no minus zero.
      const ways = CORNERS.map((corner) =>
        corner(cut)
          .map((way) => way || 0)
          .join(),
      );
      cutting = [0, 1, 2, 3].filter((i) => ways[i] !== "0,0" && ways.indexOf(ways[i]!) === i);
      boxes.forEach((element, i) => {
        const size = { left: "0", top: "0", width: `${box.width}px`, height: `${box.height}px` };
        Object.assign(element.style, { position: "absolute", pointerEvents: "none", ...size });
        // `clip`, not `hidden`: nothing that gets focus can scroll it.
        if (cutting.includes(i)) Object.assign(element.style, { overflow: "clip", borderRadius: radius });
      });
      Object.assign(outer.style, { left: `${box.left}px`, top: `${box.top}px`, zIndex });
      // The panel finds the container it was positioned in, at the same place.
      Object.assign(inner.style, { left: `${-box.left}px`, top: `${-box.top}px`, width: `${containerWidth}px`, height: `${containerHeight}px` });
    },
    pose(cut, x, y) {
      let [atX, atY] = [0, 0];
      const styles = cutting.map((i): Styled => {
        const corner = CORNERS[i]!(cut);
        const [toX, toY] = [corner[0] + x, corner[1] + y];
        const style = move(toX - atX, toY - atY);
        [atX, atY] = [toX, toY];
        return [boxes[i]!, style];
      });
      if (cutting.length) styles.push([inner, move(-atX, -atY)]);
      return [...styles, [panel, move(x, y)]];
    },
    off() {
      for (const box of boxes) box.removeAttribute("style");
      cutting = [];
    },
    remove() {
      known.delete(panel);
      if (panel.parentNode === inner && outer.isConnected) outer.before(panel);
      outer.remove();
    },
  };
  known.set(panel, self);
  return self;
}

/**
 * What lies outside of the opening on the way: an arrow, a picture that comes out of the button. A copy of it lies in a box like the panel,
 * with its classes, so the same styles apply; the original is not seen meanwhile.
 */
export function frontOf(panel: HTMLElement, outer: HTMLElement): HTMLElement {
  const front = panel.cloneNode(false) as HTMLElement;
  for (const name of front.getAttributeNames()) if (!["class", "style", "dir", "data-placement"].includes(name)) front.removeAttribute(name);
  front.setAttribute("aria-hidden", "true");
  front.setAttribute("data-panel-front", "");
  front.inert = true;
  const none = { background: "none", boxShadow: "none", pointerEvents: "none", animation: "none", transition: "none", transform: "none" };
  const free = { inset: "auto", margin: "0", maxHeight: "none", maxWidth: "none", minWidth: "0", boxSizing: "border-box", overflow: "visible" };
  Object.assign(front.style, { position: "absolute", borderColor: "transparent", ...none, ...free, zIndex: getComputedStyle(panel).zIndex });
  outer.after(front);
  return front;
}

/** `within`: what is around the part up to there comes along as empty shells without boxes, for styles that ask where a part is. */
export function copyInto(front: HTMLElement, part: HTMLElement, within?: Element): HTMLElement {
  const copy = part.cloneNode(true) as HTMLElement;
  for (const element of [copy, ...copy.querySelectorAll("*")]) {
    element.removeAttribute("id");
    // The picture is there already: Safari must not draw its copy a frame later.
    if (element instanceof HTMLImageElement) element.decoding = "sync";
  }
  let whole = copy;
  for (let box = part.parentElement; within && box && box !== within; box = box.parentElement) {
    const shell = box.cloneNode(false) as HTMLElement;
    shell.removeAttribute("id");
    shell.style.display = "contents";
    shell.append(whole);
    whole = shell;
  }
  front.append(whole);
  return copy;
}
