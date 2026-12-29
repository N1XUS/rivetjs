import { animateAfter, clamp, reducesMotion, samplesDuration, springCurve } from "../gestures/index.tsx";

/** Lets an element fade in from below after a wait. It is not seen until then. */
export function fadeUp(element: Element | null, distance: number, wait: number): void {
  if (!element?.animate || reducesMotion()) return;
  const samples = springCurve(300, 28);
  const frames = samples.map((at) => ({
    opacity: clamp(at, 0, 1),
    transform: `translate3d(0, ${distance * (1 - at)}px, 0)`,
  }));
  animateAfter(element, wait, frames, { duration: samplesDuration(samples) });
}
