import { animateAfter, reducesMotion } from "../gestures/index.tsx";

const LABELS = "[data-story-labels]";

/** Fades in everything that lies over the pictures, once the frame is nearly open. */
export function showLabels(layer: HTMLElement): void {
  for (const element of layer.querySelectorAll<HTMLElement>(LABELS))
    for (const animation of element.getAnimations?.() ?? []) animation.cancel();
  for (const element of outerLabels(layer))
    animateAfter(element, 140, [{ opacity: 0 }, { opacity: 1 }], { duration: 200 });
}

/** Fades out everything that lies over the pictures, and leaves it out of sight. */
export function hideLabels(layer: HTMLElement): void {
  for (const element of outerLabels(layer))
    element.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 110, fill: "forwards" });
}

/** The labels that can fade, without those inside of another one: they fade with it. */
function outerLabels(layer: HTMLElement): HTMLElement[] {
  if (reducesMotion()) return [];
  const all = [...layer.querySelectorAll<HTMLElement>(LABELS)];
  return all.filter((element) => canAnimate(element) && !element.parentElement?.closest(LABELS));
}

/** Tells whether this browser can animate an element at all. */
const canAnimate = (element: HTMLElement): boolean => typeof element.animate === "function";
