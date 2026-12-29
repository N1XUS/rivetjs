import { clamp, reducesMotion, springSamples } from "../gestures/index.tsx";

/** So far the card leans up or down under a finger, in degrees. */
const MOST = 14;
/** Degrees for each pixel the finger goes up or down. */
const GEAR = 0.12;
const LEVEL = { stiffness: 120, damping: 16, precision: 0.1 };
/** The length of one picture in milliseconds, as `springSamples` counts them. */
const PICTURE = 1000 / 60;

/**
 * The card leans under a finger that goes up or down, and gets level when it is let go. The tilt moves nothing by itself: the turn
 * reads it for each of its pictures, because both are in one `transform`.
 */
export function createTilt() {
  let samples: readonly number[] = [0];
  let start = 0;
  let held = 0;

  /** Gives the tilt so many milliseconds after the start of a flight. */
  const at = (ms: number): number => samples[Math.min(samples.length - 1, Math.round(ms * 0.06))]!;

  return {
    at,

    /** Stops the tilt as the next picture would show it. */
    hold(): void {
      held = at(performance.now() - start + PICTURE);
      samples = [held];
    },

    /** Leans the card for a finger that has gone `y` pixels since it was put down. */
    lean(y: number): void {
      samples = [clamp(held - y * GEAR, -MOST, MOST)];
    },

    /** Lets the card get level from where it is held. Returns how many pictures that takes. */
    release(): number {
      if (!reducesMotion()) samples = springSamples(held, 0, LEVEL);
      return samples.length;
    },

    /** Counts the time from now on: a flight begins. */
    start(): void {
      start = performance.now();
    },

    /** Makes the card level at once. */
    reset(): void {
      samples = [0];
    },
  };
}
