import { clamp } from "../gestures/utils.ts";

/** Eases a share, slow at both ends. Below 0 and above 1 it stands still. */
export const smooth = (x: number): number => {
  const share = clamp(x, 0, 1);
  return share * share * (3 - 2 * share);
};

/** The number that lies this share of the way from one to the other. */
export const mix = (from: number, to: number, share: number): number => from + (to - from) * share;

/**
 * How much of a height is seen under this lean, in radians. Never 0, also from straight above: floors of a house are set apart by a height
 * that is divided by it, and would all fall into one place.
 */
export const heightSeen = (tilt: number): number => Math.max(0.001, Math.cos(tilt));
