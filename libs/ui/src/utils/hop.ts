// A small thing jumps for joy: up, over, down, and a little squash when it lands. Heights are shares of its own size, so it is a hop at any
// size. For elements with a box (not `display: inline`).
import { animateAfter, reducesMotion } from "@rivetjs/cdk/gestures";

interface HopOptions {
  /** How high, as a share of its own height. */
  height: number;
  /** How large at the top. */
  scale: number;
  duration: number;
  /** Milliseconds until it jumps. @default 0 */
  wait?: number;
}

export function hop(element: Element, { height, scale, duration, wait = 0 }: HopOptions): void {
  if (reducesMotion() || typeof element.animate !== "function") return;
  const at = (share: number, size: string): string => `translateY(${-height * share * 100}%) scale(${size})`;
  animateAfter(
    element,
    wait,
    [
      { transform: at(0, "1"), offset: 0, easing: "cubic-bezier(.2, .7, .4, 1)" },
      { transform: at(1, String(scale)), offset: 0.34, easing: "cubic-bezier(.5, 0, .8, .5)" },
      { transform: at(0, "1.06, .92"), offset: 0.66, easing: "ease-out" },
      { transform: at(0.18, "1"), offset: 0.82, easing: "ease-in" },
      { transform: at(0, "1"), offset: 1 },
    ],
    { duration },
  );
}
