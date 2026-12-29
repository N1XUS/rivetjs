import { resist } from "../gestures/index.tsx";

/** Letting go from here on loads. The card follows the finger one to one up to here, in pixels. */
export const ARMED = 76;
/** Where the card waits while it loads, in pixels from its place. */
export const HELD = 68;
/** The most the card goes past the mark. */
const BEYOND = 140;

/** How far the card goes down when a finger has moved by `way`. Past the mark it gets slower and slower. */
export const pulled = (way: number): number => (way < ARMED ? way : ARMED + resist(way - ARMED, BEYOND));

/** The way of the finger that brings the card this far down, for a finger that catches it there. */
export function wayOf(offset: number): number {
  if (offset <= ARMED) return offset;
  const share = Math.min(0.98, (offset - ARMED) / BEYOND);
  return ARMED + ((1 / (1 - share) - 1) * BEYOND) / 0.55;
}
