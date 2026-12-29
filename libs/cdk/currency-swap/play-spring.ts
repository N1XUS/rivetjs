import { animateAfter, reducesMotion, samplesDuration, springCurve } from "../gestures/index.tsx";

/** How hard a spring pulls, and how it is braked. */
interface Spring {
  /** Pull towards the end of the motion. */
  stiffness: number;
  /** Brake that keeps the motion from swinging on. */
  damping: number;
}

/** Plays a spring from 0 to 1 in the browser, after a wait. Gives nothing back when motion is not wanted. */
export function playSpring(
  element: Element,
  { stiffness, damping }: Spring,
  wait: number,
  pose: (at: number) => Keyframe,
): Animation | undefined {
  if (reducesMotion() || typeof element.animate !== "function") return undefined;
  const samples = springCurve(stiffness, damping);
  return animateAfter(element, wait, samples.map(pose), { duration: samplesDuration(samples) });
}
