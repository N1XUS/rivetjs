import { clamp } from "../gestures/index.tsx";

/** A width and a height in pixels of the window. */
export interface Size {
  /** How wide it is, in pixels. */
  width: number;
  /** How high it is, in pixels. */
  height: number;
}

/** A rectangle in pixels of the window. */
interface Box extends Size {
  /** From the left edge of the window to its left side. */
  left: number;
  /** From the upper edge of the window to its upper side. */
  top: number;
}

/** A point in pixels of the window. */
export interface Point {
  /** From the left edge of the window. */
  x: number;
  /** From the upper edge of the window. */
  y: number;
}

/** The hole in the dark: a rectangle with round corners. */
export interface TourLight extends Box {
  /** Radius of each corner, from the top left one clockwise. */
  corners: readonly number[];
}

/** The light is so much larger than its target on every side: room for an edge that fades. */
const SOFT = 16;
/** From the target to the note, and from the note to the edge of the window. */
const GAP = 22;
const EDGE = 12;

/** The shape of the target, a little larger. The corners grow with it, so its edge is as far away there as on a side. */
export function lightOver(target: Box, corners: readonly number[] = [0, 0, 0, 0]): TourLight {
  const { left, top, width, height } = target;
  const most = Math.min(width, height) / 2;
  return {
    left: left - SOFT,
    top: top - SOFT,
    width: width + 2 * SOFT,
    height: height + 2 * SOFT,
    corners: corners.map((corner) => Math.min(corner, most) + SOFT),
  };
}

/**
 * Under a target in the upper half of the window, above one in the lower half, in the middle of a target that leaves no room. Always
 * inside the window.
 */
export function noteBeside(target: Box, note: Size, window: Size): Point {
  const isLow = target.top + target.height / 2 > window.height / 2;
  const x = target.left + target.width / 2 - note.width / 2;
  const y = isLow ? target.top - note.height - GAP : target.top + target.height + GAP;
  return {
    x: clamp(x, EDGE, Math.max(EDGE, window.width - note.width - EDGE)),
    y: clamp(y, EDGE, Math.max(EDGE, window.height - note.height - EDGE)),
  };
}
