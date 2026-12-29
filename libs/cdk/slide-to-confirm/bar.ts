import { directionOf } from "../gestures/index.tsx";
import { createLetters } from "./letters.ts";
import type { Letter } from "./letters.ts";
import { findParts } from "./parts.ts";
import type { SlideParts } from "./parts.ts";

/** A label with content of the app: it moves and fades as a whole. */
interface WholeLabel {
  /** The label, which gets the styles. */
  readonly element: HTMLElement;
  /** Where its words end, in pixels from the side where the thumb starts. */
  readonly end: number;
  /** How wide its words are. */
  readonly width: number;
}

/** The bar as it was measured at the start of a movement. All lengths are pixels. */
export interface SlideBar {
  /** The element around all parts of the bar. */
  readonly root: HTMLElement;
  /** The slider, the only part that has to be there. */
  readonly thumb: HTMLElement;
  /** The parts that were there at the last measure. */
  parts: SlideParts;
  /** Length of the bar from side to side. */
  width: number;
  /** Height of the bar, and so the width of the circle. */
  height: number;
  /** Length of the thumb along the bar. */
  thumbWidth: number;
  /** Length of the words that come behind the thumb. */
  actionWidth: number;
  /** The way of the thumb: `1` to the right, `-1` to the left. */
  sign: 1 | -1;
  /** The letters over a label with plain words. */
  readonly letters: readonly Letter[];
  /** The label without plain words. */
  whole: WholeLabel | undefined;
  /** Reads the room between the thumb and the edge of the bar. */
  inset(): number;
  /** Reads how far the thumb can go. */
  longest(): number;
  /** Finds the parts and reads all lengths. Once for each movement. */
  measure(): void;
  /** Starts a movement, and measures if none is going on. */
  wake(): void;
  /** Ends a movement: the page holds the plain text again. */
  rest(): void;
  /** Gives the label back as it was. */
  restore(): void;
}

/** Creates the measures of a bar. They are 0 until the first movement. */
export function createBar(root: HTMLElement, thumb: HTMLElement): SlideBar {
  const letters = createLetters(root.ownerDocument);

  /** Lets go of a label that moved as a whole. */
  const release = (): void => {
    if (bar.whole) Object.assign(bar.whole.element.style, { transform: "", opacity: "" });
    bar.whole = undefined;
  };

  const bar: SlideBar = {
    root,
    thumb,
    parts: findParts(root),
    width: 0,
    height: 0,
    thumbWidth: 0,
    actionWidth: 0,
    sign: 1,
    get letters() {
      return letters.all;
    },
    whole: undefined,
    inset: () => (bar.height - bar.thumbWidth) / 2,
    longest: () => Math.max(1, bar.width - bar.thumbWidth - 2 * bar.inset()),
    measure() {
      const parts = (bar.parts = findParts(root));
      release();
      letters.lay(parts.label, parts.text);
      bar.sign = directionOf(root);
      bar.width = root.offsetWidth;
      bar.height = root.offsetHeight;
      bar.thumbWidth = thumb.offsetWidth;
      bar.actionWidth = parts.action?.offsetWidth ?? 0;
      placeLetters(bar);
      if (parts.label && !parts.text) bar.whole = measureLabel(bar, parts.label);
    },
    wake() {
      if (!root.hasAttribute("data-active")) bar.measure();
      root.setAttribute("data-active", "");
      root.removeAttribute("data-failed");
    },
    rest() {
      root.removeAttribute("data-active");
      bar.restore();
    },
    restore() {
      letters.remove(bar.parts.text);
      release();
    },
  };
  return bar;
}

/** Notes where each letter stands, from the edge of the bar, whatever boxes stand between the two. */
function placeLetters({ root, parts, letters, sign, width }: SlideBar): void {
  let start = 0;
  let box = parts.label;
  while (box && box !== root) {
    start += box.offsetLeft;
    box = box.offsetParent as HTMLElement | null;
  }
  for (const letter of letters) {
    const middle = start + letter.element.offsetLeft + letter.element.offsetWidth / 2;
    letter.middle = sign === 1 ? middle : width - middle;
  }
}

/** Measures the words of a label, not the box around them, which takes all the room there is. */
function measureLabel({ root, sign, width }: SlideBar, label: HTMLElement): WholeLabel {
  const range = root.ownerDocument.createRange();
  range.selectNodeContents(label);
  const { left, right } = range.getBoundingClientRect();
  const box = root.getBoundingClientRect();
  const scale = box.width / width || 1;
  const end = (sign === 1 ? right - box.left : box.right - left) / scale;
  return { element: label, end, width: Math.max(1, (right - left) / scale) };
}
