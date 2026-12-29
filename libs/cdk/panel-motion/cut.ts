// The way every panel out of its button goes, as numbers: what is cut off when it is closed, how fast it runs, when its words are lit.
// `panel.ts` and the flyout of `app-shell` share them.
import { clamp } from "../gestures/utils.ts";
import type { Cut } from "./frames.ts";
import { paced, ramp } from "./layers.ts";
import type { Box } from "./types.ts";

/** Open looks finished after 200 ms, closed after 130. */
export const OPENING = paced(25);
export const CLOSING = paced(36);
/** A panel never starts narrower than this. */
const NARROWEST = 40;
/** How much of its height is there at the start: about one line. */
const LINE = [24, 36] as const;
/** A panel beside a row: this share of its width is still cut off at the start. */
const BESIDE = 0.55;

/** Which part of a panel of this size is seen when it is closed. */
export function closedCut(panel: Box, anchor: Box, side: string | null): Cut & { x: number; y: number } {
  const isBeside = side === "left" || side === "right";
  const line = Math.min(panel.height, clamp(anchor.height, ...LINE));
  const least = isBeside ? line : Math.min(panel.width, NARROWEST);
  /** Both ends of a side that runs along the anchor. */
  const ends = (from: number, size: number, at: number, length: number, keep: number): [number, number] => {
    const first = clamp(at - from, 0, size - keep);
    const second = clamp(from + size - at - length, 0, size - keep);
    // A point has no width: what is seen lies around it.
    const over = Math.max(0, first + second - (size - keep));
    const share = Math.min(first, over / 2);
    const rest = Math.min(second, over - share);
    return [first - Math.min(first, over - rest), second - rest];
  };
  if (isBeside) {
    const [top, bottom] = ends(panel.top, panel.height, anchor.top, anchor.height, least);
    const far = panel.width * BESIDE;
    return side === "right" ? { top, bottom, left: 0, right: far, x: -10, y: 0 } : { top, bottom, left: far, right: 0, x: 10, y: 0 };
  }
  const [left, right] = ends(panel.left, panel.width, anchor.left, anchor.width, least);
  const most = panel.height - line;
  // A panel without enough room lies over its anchor (`shouldPush`): it runs out of the edge of the anchor both ways.
  if (side === "top") {
    const gap = anchor.top - panel.top - panel.height;
    const over = clamp(-gap, 0, most);
    return { left, right, top: most - over, bottom: over, x: 0, y: over ? 0 : clamp(gap, 0, 16) + 2 };
  }
  const gap = panel.top - anchor.top - anchor.height;
  const over = side === "bottom" ? clamp(-gap, 0, most) : 0;
  return { left, right, top: over, bottom: most - over, x: 0, y: side === "bottom" && !over ? -clamp(gap, 0, 16) - 2 : 0 };
}

/** How much is seen at a moment of the way, 0 to 1. */
export type Curve = (at: number) => number;
/** The light of a panel and of the words in it. */
export interface Light {
  panel: Curve;
  words: Curve;
}

/** How much is seen on the way. The words of an opening panel wait until there is room for them, those of a closing one go first. */
export const SEEN: Record<0 | 1, Light> = {
  1: { panel: (at) => ramp(at, 0, 0.23), words: (at) => ramp(at, 0.37, 0.37) },
  0: { panel: (at) => ramp(at, 0, 0.37), words: (at) => ramp(at, 0.6, 0.37) },
};

/** `curve` from `at` on, stretched so that it begins with what is seen: nothing jumps when a panel turns round. */
export const joined = (curve: Curve, at: number, seen: number, to: 0 | 1): Curve => {
  const here = curve(at);
  if (to) return here < 1 ? (k) => seen + (1 - seen) * ramp(curve(k), here, 1 - here) : (k) => seen + (1 - seen) * ramp(k, at, 1 - at);
  return here > 0 ? (k) => Math.min(1, (seen * curve(k)) / here) : (k) => seen * ramp(k, 0, at);
};
