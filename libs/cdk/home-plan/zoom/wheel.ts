import { clamp } from "../../gestures/index.tsx";
import { isApart } from "../press-targets.ts";
import type { Closer } from "./closer.ts";
import type { Listeners, Spot } from "./types.ts";

/** A wheel that turns this far in one event is a mouse wheel, not a trackpad. */
const COARSE = 40;

/** Safari tells a pinch on a trackpad with events of its own, which the DOM types do not know. */
interface GestureEvent extends Event {
  /** How far the fingers are apart, 1 at the beginning. */
  scale?: number;
}

/** What the trackpad needs to know of the root. */
interface WheelParts {
  /** The picture that is zoomed. */
  closer: Closer;
  /** Whether the app wants the house to be zoomed at all. */
  isOn(): boolean;
  /** Finds the place of an event on the root. */
  spotOf(event: MouseEvent): Spot;
}

/**
 * Hears a pinch on a trackpad: Chrome and Firefox tell it as a wheel with Ctrl, Safari with events of its own. A plain wheel is the
 * page's.
 */
export function createWheel(root: HTMLElement, { closer, isOn, spotOf }: WheelParts): Listeners {
  const { navigator } = root.ownerDocument.defaultView!;
  let lastScale = 1;

  /** Follows a trackpad at once, and a mouse wheel in a smooth step. */
  const onWheel = (event: WheelEvent): void => {
    if (!event.ctrlKey || !isOn() || isApart(event.target)) return;
    event.preventDefault();
    const factor = Math.exp(-clamp(event.deltaY, -COARSE, COARSE) * 0.012);
    if (Math.abs(event.deltaY) < COARSE) closer.byNow(factor, spotOf(event));
    else closer.by(factor, spotOf(event));
  };

  /** Follows the pinch events of Safari. */
  const onGesture = (event: GestureEvent): void => {
    // Fingers on the glass are seen as touches already.
    if (navigator.maxTouchPoints || !isOn()) return;
    event.preventDefault();
    const scale = event.scale ?? 1;
    if (event.type === "gesturechange")
      closer.byNow(scale / lastScale, spotOf(event as unknown as MouseEvent));
    lastScale = scale;
  };

  const firm = { passive: false };
  return [
    ["wheel", onWheel as EventListener, firm],
    ["gesturestart", onGesture, firm],
    ["gesturechange", onGesture, firm],
  ];
}
