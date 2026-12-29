import { animateAfter, moveFocus, reducesMotion, samplesDuration, springCurve } from "../gestures/index.tsx";
import type { Point, Size } from "./place.ts";
import { createTravel, mix } from "./travel.ts";

const PACE = { stiffness: 210, damping: 25 };
/** What cannot be pressed now, so the step waits for something. */
const OFF = ":disabled, [aria-disabled=true]";
const WORDS_COME = [
  { opacity: 0, transform: "translateY(6px)" },
  { opacity: 1, transform: "none" },
];

/** The note beside the light: where it goes, how high it is, its words and its focus. */
export function createNote(element: HTMLElement) {
  const travel = createTravel<Point>({
    element,
    pace: PACE,
    between: (from, to, share) => ({ x: mix(from.x, to.x, share), y: mix(from.y, to.y, share) }),
    distance: (from, to) => [to.x - from.x, to.y - from.y],
    stylesAt: ({ x, y }) => ({ transform: `translate(${x}px, ${y}px)` }),
  });
  /** The height the note rests at, also while it is still growing. */
  let restHeight = 0;
  let growing: Animation | undefined;

  /** The button or field that keeps the focus from step to step. */
  const focusTarget = (): HTMLElement | null => element.querySelector("[data-tour-focus]");
  /** Tells whether the step asks for something before it goes on. */
  const isHeld = (): boolean => focusTarget()?.matches(OFF) ?? false;

  return {
    ...travel,
    isHeld,

    /** The words have changed: the box follows them from the height that is seen. */
    fitWords(isFirst: boolean): void {
      const isGrowing = growing?.playState === "running";
      const seen = isGrowing ? element.getBoundingClientRect().height : restHeight;
      growing?.cancel();
      growing = undefined;
      restHeight = element.offsetHeight;
      const isSame = Math.abs(seen - restHeight) < 1;
      if (isFirst || reducesMotion() || !element.animate || isSame) return;
      const samples = springCurve(PACE.stiffness, PACE.damping);
      const frames = samples.map((share) => ({ height: `${mix(seen, restHeight, share).toFixed(2)}px` }));
      growing = element.animate(frames, { duration: samplesDuration(samples) });
    },

    /** Measures the note as it will be when it rests. */
    size(): Size {
      if (growing?.playState !== "running") restHeight = element.offsetHeight;
      return { width: element.offsetWidth, height: restHeight };
    },

    /** Tells whether something in the note got larger or smaller by itself, such as a picture that has arrived. */
    hasOtherHeight(): boolean {
      const isOurs = !!growing && growing.playState !== "finished";
      return !isOurs && element.offsetHeight !== restHeight;
    },

    /** Lets the words of a new step come in, a moment after the old ones have gone. */
    showWords(): void {
      const words = reducesMotion() ? null : element.querySelector<HTMLElement>("[data-tour-text]");
      if (!words?.animate) return;
      animateAfter(words, 60, WORDS_COME, { duration: 260, easing: "cubic-bezier(0.32, 0.72, 0, 1)" });
    },

    /** Takes the focus the first time, and when what had it went away with its step or cannot be used. */
    takeFocus(isFirst: boolean): void {
      const active = element.ownerDocument.activeElement;
      if (!isFirst && element.contains(active) && !active?.matches(OFF)) return;
      moveFocus(isHeld() ? element : (focusTarget() ?? element));
    },

    /** Puts the height at its end at once; the way goes on until `stop`. */
    stopGrowing: (): void => growing?.cancel(),
  };
}
