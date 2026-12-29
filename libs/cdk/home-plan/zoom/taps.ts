import { controlIn } from "../../gestures/index.tsx";
import { isApart } from "../press-targets.ts";
import type { Listeners, Spot } from "./types.ts";

/** Two taps belong together when they are at most this long from each other, in ms. */
const TWICE = 320;
/** Two taps belong together when they are at most this far from each other, in pixels. */
const NEAR = 28;

/** Whether two places are so close that a finger means the same one. */
const isNear = (a: Spot, b: Spot): boolean => Math.hypot(a[0] - b[0], a[1] - b[1]) < NEAR;

/** What the taps need to know, and what they do. */
interface TapParts {
  /** Whether two taps mean anything now. */
  isOn(): boolean;
  /** Finds the place of an event on the root. */
  spotOf(event: PointerEvent): Spot;
  /** Called with the place of the second tap. */
  onTwice(spot: Spot): void;
}

/** A finger that came down and was not lifted yet. */
interface Press {
  /** Where the finger came down. */
  readonly spot: Spot;
  /** Whether there was nothing under it that needs the press. */
  readonly isFree: boolean;
}

/** A tap that may be the first of two. */
interface Tap {
  /** Where the finger was lifted. */
  readonly spot: Spot;
  /** The time when it was lifted, in ms. */
  readonly time: number;
}

/** Hears two quick taps where there is no button: on a room the first one opens it already. */
export function createTaps(root: HTMLElement, { isOn, onTwice, spotOf }: TapParts): Listeners {
  let down: Press | undefined;
  let lastTap: Tap | undefined;

  /** Remembers where a finger came down. A second finger makes a pinch of it, not a tap. */
  const onDown = (event: PointerEvent): void => {
    if (!event.isPrimary) {
      down = lastTap = undefined;
      return;
    }
    const isFree = event.button === 0 && !isApart(event.target) && !controlIn(event.target, root);
    down = { spot: spotOf(event), isFree };
  };

  /** Counts a tap when the finger is lifted where it came down. */
  const onUp = (event: PointerEvent): void => {
    const spot = spotOf(event);
    const isTap = down?.isFree && isNear(down.spot, spot) && !controlIn(event.target, root);
    const before = lastTap;
    down = lastTap = undefined;
    if (!isTap || !isOn()) return;
    if (before && event.timeStamp - before.time < TWICE && isNear(before.spot, spot)) onTwice(spot);
    else lastTap = { spot, time: event.timeStamp };
  };

  return [
    ["pointerdown", onDown as EventListener],
    ["pointerup", onUp as EventListener],
  ];
}
