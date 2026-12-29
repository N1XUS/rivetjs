import { reducesMotion } from "../gestures/index.tsx";

/** Fast at the start and a long way out: the curve of everything here that is no spring. */
export const FLUID = "cubic-bezier(0.32, 0.72, 0, 1)";

/** Resolves once the transitions in `layer` have ended. */
export const settled = (layer: HTMLElement): Promise<unknown> =>
  Promise.allSettled(layer.getAnimations({ subtree: true }).map((animation) => animation.finished));

/** Fades or grows something once, off the main thread. Resolves at the end. */
export const play = async (element: HTMLElement, frames: Keyframe[], duration: number): Promise<void> => {
  if (reducesMotion()) return;
  await element.animate(frames, { duration, easing: FLUID, fill: "forwards" }).finished.catch(() => {});
};
