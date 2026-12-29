import { animateAfter } from "../gestures/index.tsx";
import type { AfterTiming } from "../gestures/index.tsx";
import { RATE } from "./springs.ts";

/** One change under way, see `createFlight`. */
export type Flight = ReturnType<typeof createFlight>;

/** Holds the animations and timers of one change, so that they end together. The animation of the shape is its clock. */
export function createFlight() {
  let animations: Animation[] = [];
  let timers: ReturnType<typeof setTimeout>[] = [];
  let clock: Animation | undefined;

  /** Runs something later, unless the change is over by then. */
  const later = (ms: number, run: () => void): void => {
    timers.push(setTimeout(run, ms));
  };

  /** Plays keyframes on a part that may be missing, and keeps their last picture until the end of the change. */
  const play = (
    element: Element | null | undefined,
    keyframes: Keyframe[],
    timing: AfterTiming,
    wait = 0,
  ): Animation | undefined => {
    if (!element) return undefined;
    const animation = animateAfter(element, wait, keyframes, { fill: "both", ...timing });
    animations.push(animation);
    return animation;
  };

  return {
    later,
    play,
    /** Tells whether a change is under way. */
    isRunning: (): boolean => clock !== undefined,
    /** Frames since the change began, 0 at rest. */
    frame: (): number => ((Number(clock?.currentTime) || 0) * RATE) / 1000,
    /** Makes an animation the clock, and calls `onEnd` when it is over and `isReady` says so. */
    follow(animation: Animation, isReady: () => boolean, onEnd: () => void): void {
      clock = animation;
      /** Asks again until nothing else of the change is moving. */
      const end = (): void => {
        if (clock !== animation) return;
        if (isReady()) onEnd();
        else later(40, end);
      };
      animation.onfinish = end;
    },
    /** Takes away every animation and timer at once. */
    clear(): void {
      for (const timer of timers) clearTimeout(timer);
      const all = animations;
      timers = [];
      animations = [];
      clock = undefined;
      for (const animation of all) animation.cancel();
    },
  };
}
