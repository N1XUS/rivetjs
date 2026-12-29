// A slider that is grabbed anywhere and moves from where it stands, for a tile that is its own track: a press does not make it jump to
// the finger, so a tap is free for something else, such as on and off.
// The state is the one of `Slider`; `attachDrag` decides what a finger means, so a scroll that starts here belongs to the page.
import { untrack } from "@rivetjs/reactivity";

import { attachDrag, clamp, directionOf, resist, springValue, tick, type Gesture } from "../gestures/index.tsx";
import { getThumbPositionPercent, isSliderDisabled, setThumbDragPercent, setThumbDragging, setThumbPercent, type SliderState } from "./state.ts";

export interface SliderGrabOptions {
  /** Pressed and let go in place. */
  onTap?: () => void;
  onGrab?: () => void;
  /** Let go below this share of the way, the slider goes to its start: a lamp at 2% is meant to be off. @default 0 */
  startsBelow?: number;
  /** Follows the finger a little past an end and comes back. By default nothing does. */
  body?: HTMLElement | null;
}

/** How far the body follows past an end, in pixels. */
const PAST = 9;

const grabs = new WeakMap<HTMLElement, Gesture>();

/** Attach once per track; asked again, it returns the first one. Horizontal, one thumb. The track needs `touch-action: pan-y`. */
export function attachSliderGrab(track: HTMLElement, state: SliderState, options: SliderGrabOptions = {}): Gesture {
  const existing = grabs.get(track);
  if (existing) return existing;
  const { body } = options;
  const past = springValue(0, { pose: (x) => (body ? [[body, { transform: x ? `translateX(${x.toFixed(2)}px)` : "" }]] : []) });
  let from = 0;
  let width = 1;
  let sign = 1;
  let last = 0;
  const gesture = attachDrag(track, {
    axis: "x",
    canStart: () => !untrack(() => isSliderDisabled(state)),
    onStart() {
      from = last = untrack(() => getThumbPositionPercent(state, 0));
      width = track.offsetWidth || 1;
      sign = directionOf(track);
      past.stop();
      options.onGrab?.();
      setThumbDragging(state, 0, true);
    },
    onMove({ x }) {
      const wish = from + (sign * x) / width;
      const next = clamp(wish, 0, 1);
      if (next !== last && (next === 0 || next === 1)) tick(8);
      last = next;
      setThumbPercent(state, 0, next);
      setThumbDragPercent(state, 0, next);
      past.set(sign * resist((wish - next) * width, PAST));
    },
    onEnd({ isCancelled }) {
      if (!isCancelled && last > 0 && last < (options.startsBelow ?? 0)) setThumbPercent(state, 0, 0);
      setThumbDragging(state, 0, false);
      past.to(0, { velocity: 0, stiffness: 420, damping: 22 });
    },
    onTap: () => options.onTap?.(),
  });
  const self: Gesture = {
    press: gesture.press,
    cancel: gesture.cancel,
    destroy() {
      gesture.destroy();
      past.stop();
      grabs.delete(track);
    },
  };
  grabs.set(track, self);
  return self;
}
