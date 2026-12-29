import { waitFirst } from "./spring.ts";

export interface AfterTiming extends Omit<KeyframeAnimationOptions, "delay" | "duration" | "easing"> {
  duration: number;
  /** Between each pair of frames that has none of its own. @default "linear" */
  easing?: string;
}

/**
 * `element.animate` that stands in its first frame for `wait` ms (`waitFirst`), then plays. Frames may have an `offset` of their own, and
 * `easing` holds for each pair of them, not for the whole. `currentTime` counts the wait.
 */
export function animateAfter(element: Element, wait: number, frames: readonly Keyframe[], { duration, easing = "linear", ...timing }: AfterTiming): Animation {
  const own = frames.map((frame) => ({
    easing,
    ...frame,
    ...(frame.offset != null && wait > 0 && { offset: (wait + frame.offset * duration) / (wait + duration) }),
  }));
  const [all, options] = waitFirst(own, duration, wait);
  return element.animate(all, { ...timing, ...options });
}
