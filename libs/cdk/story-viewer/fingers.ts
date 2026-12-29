import { attachDrag, controlIn, directionOf, moveFocus, resist } from "../gestures/index.tsx";
import type { SpringValue } from "../gestures/index.tsx";
import type { Clock } from "./clock.ts";
import { CLOSE } from "./face-flight.ts";
import type { Slide } from "./slide.ts";

/** A finger that rests longer than this wants to look, not to go on. */
const LOOKS = 220;
/** Share of the frame on the side for "back". */
const BACK = 0.3;
/** Pixels the frame is pulled down to close it, and the speed that is enough without them. */
const PULLED = 90;
const FAST = 600;
/** How far the frame follows a finger upwards, where nothing is. */
const UPWARDS = 40;

/** What fingers move, and what they can cause. */
interface FingerOptions {
  /** The clock, which stands while a finger is on the picture. */
  clock: Clock;
  /** The way from one person to the next. */
  slide: Slide;
  /** How far the frame is pulled down, in pixels. */
  pull: SpringValue;
  /** Tells whether the viewer is open and not closing. */
  isOpen(): boolean;
  /** Tells whether somebody writes in a field of the frame. */
  isTyping(): boolean;
  /** Goes to the next picture or the one before. */
  step(by: 1 | -1): void;
  /** Closes the viewer with the speed of the finger. */
  close(velocity: number): void;
}

/** A tap goes on or back, a resting finger looks, a drag aside changes the person, a pull down closes. */
export function createFingers(frame: HTMLElement, options: FingerOptions) {
  const { clock, slide, pull } = options;
  let isSideways = false;
  let pulledFrom = 0;
  let landedAt = 0;
  /** This press took the focus out of a field: that is all it does. */
  let hasLeftField = false;
  let resting: ReturnType<typeof setTimeout> | undefined;

  /** Tells whether an event is for a button, link or field in the frame. */
  const isControl = (target: EventTarget | null): boolean => controlIn(target, frame) !== null;

  /** Ends the rest of a finger: the labels come back and the clock runs. */
  const endRest = (): void => {
    clearTimeout(resting);
    frame.removeAttribute("data-held");
    clock.hold("held", false);
  };

  /** Stops the clock under a finger, before anybody knows what it is going to do. */
  const onDown = (event: PointerEvent): void => {
    const isFirst = event.button === 0 && event.isPrimary;
    if (!options.isOpen() || !isFirst || isControl(event.target)) return;
    landedAt = performance.now();
    hasLeftField = options.isTyping();
    if (hasLeftField) moveFocus(frame);
    clock.hold("held", true);
    clearTimeout(resting);
    resting = setTimeout(() => frame.setAttribute("data-held", ""), LOOKS);
  };

  /** Lets the clock run again when the finger is gone. */
  const onUp = (event: PointerEvent): void => {
    if (event.isPrimary) endRest();
  };

  const drag = attachDrag(frame, {
    canStart: (event) => options.isOpen() && !isControl(event.target),
    canDrag(x, y) {
      isSideways = Math.abs(x) > Math.abs(y);
      return true;
    },
    onStart() {
      clearTimeout(resting);
      // A frame that springs back from a pull goes on doing so while it is dragged aside.
      if (isSideways) return slide.grab();
      pulledFrom = pull.get();
      pull.stop();
    },
    onMove({ x, y }) {
      if (isSideways) return slide.drag(x);
      const way = pulledFrom + y;
      pull.set(way > 0 ? way : resist(way, UPWARDS));
    },
    onEnd(end) {
      endRest();
      if (!options.isOpen()) return;
      if (isSideways) return slide.release(end);
      const isPulled = pulledFrom + end.y > PULLED || end.vy > FAST;
      if (isPulled && !end.isCancelled) options.close(end.vy);
      else pull.to(0, { velocity: end.vy, ...CLOSE });
    },
    onTap(event) {
      const isLook = performance.now() - landedAt > LOOKS;
      endRest();
      if (isLook || hasLeftField || !options.isOpen()) return;
      const box = frame.getBoundingClientRect();
      const fromLeft = (event.clientX - box.left) / box.width;
      const fromStart = directionOf(frame) > 0 ? fromLeft : 1 - fromLeft;
      options.step(fromStart < BACK ? -1 : 1);
    },
  });

  frame.addEventListener("pointerdown", onDown);
  frame.addEventListener("pointerup", onUp);
  frame.addEventListener("pointercancel", onUp);

  return {
    /** Lets go of a drag, as if the finger had been taken away. */
    dropDrag: (): void => drag.cancel(),
    /** Takes a press that began before the viewer was attached. */
    press(event: PointerEvent): void {
      onDown(event);
      drag.press(event);
    },
    /** Lets go of the finger, whether it drags or rests. */
    cancel(): void {
      drag.cancel();
      endRest();
    },
    /** Stops listening to fingers on the frame. */
    destroy(): void {
      clearTimeout(resting);
      drag.destroy();
      frame.removeEventListener("pointerdown", onDown);
      frame.removeEventListener("pointerup", onUp);
      frame.removeEventListener("pointercancel", onUp);
    },
  };
}
