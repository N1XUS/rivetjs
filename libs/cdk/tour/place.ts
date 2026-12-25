// Where the light and the note go. Pixels of the window.
import { clamp } from "../gestures/index.tsx";

export interface TourLight {
  /** Middle of the hole. */
  x: number;
  y: number;
  /** Half of its width and height. */
  rx: number;
  ry: number;
}
interface Box {
  left: number;
  top: number;
  width: number;
  height: number;
}

/** Wider than this, the hole is an ellipse that reaches past the ends. */
const LONG = 120;
/** The smallest half of a light: a 24 pixel target. */
export const SMALLEST = 24;
/** From the target to the note, and from the note to the edge of the window. */
const GAP = 22;
const EDGE = 12;

export function lightOver(target: Box): TourLight {
  const { left, top, width, height } = target;
  const isLong = width > LONG;
  return {
    x: left + width / 2,
    y: top + height / 2,
    rx: Math.max(SMALLEST, (width / 2) * (isLong ? 1.1 : 1) + 12),
    ry: Math.max(SMALLEST, height / 2 + (isLong ? 4 : 12)),
  };
}

/**
 * Under a target in the upper half of the window, above one in the lower half, in the middle of a target that leaves no room. Always
 * inside the window.
 */
export function noteBeside(target: Box, note: { width: number; height: number }, window: { width: number; height: number }): { x: number; y: number } {
  const isLow = target.top + target.height / 2 > window.height / 2;
  const y = isLow ? target.top - note.height - GAP : target.top + target.height + GAP;
  return {
    x: clamp(target.left + target.width / 2 - note.width / 2, EDGE, Math.max(EDGE, window.width - note.width - EDGE)),
    y: clamp(y, EDGE, Math.max(EDGE, window.height - note.height - EDGE)),
  };
}
