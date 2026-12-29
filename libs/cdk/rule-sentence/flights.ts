import { reducesMotion, samplesDuration, springCurve } from "../gestures/index.tsx";
import type { RuleParts } from "./parts.ts";

/** How something looks at a share of its way. A spring may go past 1. */
type Pose = (share: number) => Keyframe;

/** The spring something moves with. */
interface FlightSpring {
  /** How strongly it pulls back. */
  stiffness: number;
  /** How soon it comes to rest. */
  damping: number;
  /** When it begins, in milliseconds from now. */
  delay?: number;
}

/** How something goes away, once it has been taken out of the sentence. */
interface Exit {
  /** How it looks at the end, beside being gone. */
  to: Keyframe;
  /** How long it takes, in milliseconds. */
  duration: number;
  /** When it begins, in milliseconds from now. */
  delay?: number;
}

/** Everything that moves in one sentence. */
export interface Flights {
  /** Whether nothing may move: the reader wants it so, or there is no stage. */
  isStill(): boolean;
  /** Moves an element with a spring, in place of what it was doing. */
  play(element: HTMLElement, pose: Pose, spring: FlightSpring): Animation;
  /** Shakes an element, for a rule that stops at it. */
  shake(element: HTMLElement): void;
  /** Draws a picture over the sentence and lets it go away. */
  leave(ghost: HTMLElement, exit: Exit): void;
  /** Takes the motion off everything: it stands where it belongs. */
  settle(): void;
  /** Ends all motion and takes the pictures away. */
  destroy(): void;
}

/** A number between two others, at a share of the way. */
export const mix = (a: number, b: number, share: number): number => a + (b - a) * share;
/** A `transform` that moves by so many pixels. */
export const move = (x: number, y: number): string => `translate(${x.toFixed(2)}px, ${y.toFixed(2)}px)`;

/** Runs the browser animations of a sentence, one for each element. */
export function createFlights(parts: RuleParts): Flights {
  const running = new Map<Element, Animation>();
  return {
    isStill: () => reducesMotion() || !parts.find("stage")?.animate,
    play(element, pose, { stiffness, damping, delay = 0 }) {
      const curve = springCurve(stiffness, damping);
      running.get(element)?.cancel();
      const flight = element.animate(curve.map(pose), {
        duration: samplesDuration(curve),
        delay,
        fill: "backwards",
      });
      running.set(element, flight);
      flight.onfinish = () => {
        if (running.get(element) === flight) running.delete(element);
      };
      return flight;
    },
    shake(element) {
      const frames = [0, -5, 4, -3, 2, 0].map((x) => ({ transform: move(x, 0) }));
      running.set(element, element.animate(frames, { duration: 300, easing: "ease-out" }));
    },
    leave(ghost, { to, duration, delay = 0 }) {
      const layer = parts.find("layer");
      if (!layer) return;
      layer.append(ghost);
      const start = { opacity: getComputedStyle(ghost).opacity, transform: "none" };
      const exit = ghost.animate([start, { opacity: 0, ...to }], {
        duration,
        delay,
        easing: "ease-out",
        fill: "both",
      });
      exit.onfinish = () => ghost.remove();
    },
    settle() {
      for (const flight of running.values()) flight.cancel();
      running.clear();
    },
    destroy() {
      for (const flight of running.values()) flight.cancel();
      parts.find("layer")?.replaceChildren();
    },
  } satisfies Flights;
}
