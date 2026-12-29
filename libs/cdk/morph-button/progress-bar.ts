import { animateAfter, clamp, directionOf } from "../gestures/index.tsx";
import { rollNumber, stopNumberRoll } from "../text-transition/index.tsx";
import type { MorphParts } from "./parts.ts";

/** Two ends of a piece of the bar, 0 to 1 from its left end. */
export type Piece = readonly [from: number, to: number];

/** What the bar has to ask before it moves or writes. */
interface ProgressOptions {
  /** Writes the text for `0` to `100`. */
  format(percent: number): string;
  /** Tells whether nothing may move. */
  isStill(): boolean;
}

/** How much is done, as a bar and as text. A piece travels along the bar while nobody knows. */
export function createProgressBar({ root, bar, fill, amount }: MorphParts, options: ProgressOptions) {
  /** Shows a share of 0 to 1; the bar and the digits go there. */
  const moveTo = (share: number, text: string): void => {
    fill?.style.setProperty("--morph-button-progress", `${share}`);
    if (amount) rollNumber(amount, text, { motion: "step" });
  };

  /** Shows a share of 0 to 1 at once, without the transition of the CSS. */
  const jumpTo = (share: number, text: string): void => {
    if (fill) {
      fill.style.transition = "none";
      fill.style.setProperty("--morph-button-progress", `${share}`);
      void fill.offsetWidth;
      fill.style.transition = "";
    }
    if (!amount) return;
    stopNumberRoll(amount);
    amount.textContent = text;
  };

  /** Lets the travelling piece grow or shrink to a known share, from where it is. */
  const settle = (piece: Piece | undefined, share: number): void => {
    if (!fill || !piece) return;
    const known: Piece = directionOf(root) === 1 ? [0, share] : [1 - share, 1];
    // Ends on what the CSS says, so nothing has to be taken away.
    animateAfter(fill, 0, [pieceFrame(piece), pieceFrame(known)], { duration: 170, easing: "ease-out" });
  };

  /**
   * Reads where the travelling piece is seen. Call it before a new status is set: the bar is part of the shape, and closed to a circle
   * the shape has no room for it.
   */
  const readPiece = (): Piece | undefined => {
    if (!bar?.hasAttribute("data-unknown") || !fill || options.isStill()) return undefined;
    const room = bar.getBoundingClientRect();
    if (!room.width) return undefined;
    const box = fill.getBoundingClientRect();
    const from = clamp((box.left - room.left) / room.width, 0, 1);
    const to = clamp((box.right - room.left) / room.width, 0, 1);
    if (to > from) return [from, to];
    // Out of the bar at this moment: it comes in at the start.
    const start = directionOf(root) === 1 ? 0 : 1;
    return [start, start];
  };

  return {
    readPiece,

    /** Shows how much is done, `undefined` when nobody knows. Moves there only while the work goes on. */
    show(value: number | undefined, isPending: boolean): void {
      if (!bar) return;
      const piece = value !== undefined && isPending ? readPiece() : undefined;
      bar.toggleAttribute("data-unknown", value === undefined);
      const percent = clamp(value ?? 0, 0, 100);
      const text = value === undefined ? "" : options.format(percent);
      if (isPending && !piece) moveTo(percent / 100, text);
      else jumpTo(percent / 100, text);
      settle(piece, percent / 100);
    },

    /** Fills the bar to its end before it goes. */
    fillUp(piece: Piece | undefined): void {
      if (!bar) return;
      const isUnknown = bar.hasAttribute("data-unknown");
      bar.removeAttribute("data-unknown");
      if (isUnknown) jumpTo(1, "");
      else moveTo(1, options.format(100));
      settle(piece, 1);
    },

    /** Empties the bar for the next time. The text stays, it is still leaving. */
    empty(): void {
      fill?.style.setProperty("--morph-button-progress", "0");
    },

    /** Ends the motion of the digits. */
    destroy(): void {
      if (amount) stopNumberRoll(amount);
    },
  };
}

/** Draws a piece of the bar with a transform only. */
const pieceFrame = ([from, to]: Piece): Keyframe => ({
  transform: `translateX(${(from * 100).toFixed(2)}%) scaleX(${(to - from).toFixed(4)})`,
  transformOrigin: "0 0",
});
