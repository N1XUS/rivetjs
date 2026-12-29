import { reducesMotion } from "../gestures/index.tsx";

/** Offset of an empty ring in lengths: a little more than one, or the round end would still be seen. */
const EMPTY = 1.2;
/** From here on nothing of the ring is seen. */
const JUST_EMPTY = 1.06;

/** How the ring looks at one moment, so that the next motion can go on from there. */
export interface RingLook {
  /** How much of the ring is missing, in lengths: 0 is full, 1 is empty. */
  offset: number;
  /** How far the ring has faded, 1 when it has not. */
  opacity: number;
}

/**
 * The ring around the button: a circle dashed once as long as it is. It shows how far the hold is, then how long the door stays open.
 * Each motion starts from where the last one is.
 */
export function createLockRing(button: HTMLElement) {
  const ring = button.querySelector<SVGElement>("[data-lock-ring]");
  const length = 2 * Math.PI * Number(ring?.getAttribute("r") ?? 0);
  let running: Animation | undefined;

  /** Writes the offset for a missing share of the ring. */
  const missing = (share: number): Keyframe => ({ strokeDashoffset: `${(share * length).toFixed(2)}px` });

  /** Reads where the ring is seen now, in the middle of a motion too. */
  const look = (): RingLook => {
    if (!ring) return { offset: 1, opacity: 1 };
    const style = getComputedStyle(ring);
    const offset = (parseFloat(style.strokeDashoffset) || 0) / length;
    return { offset: Math.min(JUST_EMPTY, offset), opacity: Number(style.opacity) };
  };

  /** Starts a motion, and ends the one before only when the new one is there. */
  const play = (frames: Keyframe[], timing: KeyframeAnimationOptions): void => {
    const before = running;
    running = typeof ring?.animate === "function" ? ring.animate(frames, timing) : undefined;
    before?.cancel();
  };

  /** Ends any motion and leaves the ring to CSS, which draws it empty. */
  const clear = (): void => {
    running?.cancel();
    running = undefined;
  };

  return {
    look,
    clear,

    /** Fills the ring while the button is held. Also with reduced motion: it says how long to hold. */
    fill(duration: number, elapsed: number): void {
      play([missing(look().offset), missing(0)], { duration, fill: "forwards" });
      if (running) running.currentTime = elapsed;
    },

    /** Lets the ring run back when the button was not held long enough. */
    empty(): void {
      const { offset } = look();
      if (offset >= 1) return clear();
      const duration = reducesMotion() ? 1 : 260 * (1 - offset);
      play([missing(offset), missing(EMPTY)], { duration, easing: "ease-out" });
    },

    /** Closes the rest of the ring while the lock is asked. */
    close({ offset }: RingLook): void {
      if (reducesMotion() || offset < 0.01) return clear();
      const duration = 260 + 260 * offset;
      play([missing(offset), missing(0)], { duration, easing: "cubic-bezier(0.3, 0, 0.1, 1)" });
    },

    /** Runs the ring down in the time the door stays open. */
    runDown(duration: number): void {
      play([missing(0), missing(EMPTY)], { duration, fill: "forwards" });
    },

    /** Fades out what is left of the ring when the door is locked. */
    fadeOut({ offset, opacity }: RingLook): void {
      if (reducesMotion() || offset >= 1) return clear();
      const frames = [
        { ...missing(offset), opacity },
        { ...missing(offset), opacity: 0 },
      ];
      play(frames, { duration: 320, easing: "ease-out" });
    },
  };
}
