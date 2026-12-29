import { attachDrag, directionOf } from "@rivetjs/cdk/gestures";
import type { Gesture } from "@rivetjs/cdk/gestures";

import { itemsOf, playStars } from "./rating-motion.ts";

/** Pixels before a press becomes a slide. */
const THRESHOLD = 7;

/** Lets a finger slide over the stars. The page is told once, when it lifts. */
export function slideStars(root: HTMLElement, valueOf: () => number): Gesture {
  let before = 0;
  let now = 0;
  /** Lists the radios behind the stars, which hold the value. */
  const radios = (): HTMLInputElement[] => [...root.querySelectorAll<HTMLInputElement>("input[type=radio]")];
  /** Fills the stars up to a value, without telling the app. */
  const show = (value: number, isHeld: boolean): void => {
    if (value === now) return;
    radios().forEach((radio, i) => (radio.checked = i + 1 === value));
    playStars(root, now, value, isHeld);
    now = value;
  };
  return attachDrag(root, {
    axis: "x",
    threshold: THRESHOLD,
    onStart() {
      before = now = valueOf();
      root.setAttribute("data-dragging", "true");
    },
    onMove(_, event) {
      show(Math.max(1, starsPassed(root, event.clientX)), true);
    },
    onEnd({ isCancelled }) {
      if (isCancelled) show(before, false);
      else if (now !== before) radios()[now - 1]?.dispatchEvent(new Event("change", { bubbles: true }));
      root.removeAttribute("data-dragging");
    },
  });
}

/** Counts the stars that a finger at `x` has reached, from the side where a line of text begins. */
function starsPassed(root: HTMLElement, x: number): number {
  const boxes = itemsOf(root).map((item) => item.getBoundingClientRect());
  const isRtl = directionOf(root) < 0;
  return boxes.filter((box) => (isRtl ? x < box.right : x > box.left)).length;
}
