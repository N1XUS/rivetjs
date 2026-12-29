import { animateAfter, reducesMotion } from "../gestures/index.tsx";

/** Quick at first, soft at the end. */
export const FAST = "cubic-bezier(0.2, 0, 0, 1)";

/** Row and bar, which fade into each other. */
export interface Fades {
  /** Shows or hides an element. `from`: how visible it was before the state changed. */
  fade: (element: HTMLElement, isShown: boolean, from: number) => void;
  /** Ends all of them at once. */
  cancel: () => void;
}

/** Fades elements that CSS shows and hides at once. */
export function createFades(): Fades {
  const running = new Map<HTMLElement, Animation>();
  const self: Fades = {
    fade(element, isShown, from) {
      running.get(element)?.cancel();
      if (reducesMotion()) return;
      // What was not seen yet waits until the other one is almost gone.
      const wait = isShown && !from ? 90 : 0;
      const frames = [blurredAt(from), blurredAt(isShown ? 1 : 0)];
      const timing = { duration: isShown ? 220 : 120, easing: FAST };
      running.set(element, animateAfter(element, wait, frames, timing));
    },
    cancel() {
      for (const animation of running.values()) animation.cancel();
    },
  };
  return self;
}

/** The less it is seen the more it is blurred. */
const blurredAt = (opacity: number): Keyframe => ({
  opacity,
  filter: `blur(${4 * (1 - opacity)}px)`,
  visibility: "visible",
});

/** How visible an element is at this moment, from 0 to 1. */
export const visibilityOf = (element: HTMLElement): number => {
  const look = getComputedStyle(element);
  return look.visibility === "hidden" ? 0 : Number(look.opacity);
};
