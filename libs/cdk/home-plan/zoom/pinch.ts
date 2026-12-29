import { resist } from "../../gestures/index.tsx";
import { isApart } from "../press-targets.ts";
import { MOST } from "./closer.ts";
import type { Closer } from "./closer.ts";
import type { HomeZoomOptions, Listeners, Spot } from "./types.ts";

/** A pinch that ends below this scale leaves the room. */
const SMALL = 0.86;
/** The speed of a release is measured over this time, in ms. */
const LAST_PART = 90;
/** Fingers that rested for this long before they were lifted throw nothing, in ms. */
const RESTED = 60;

/** Where the fingers are, all together. */
interface Reading {
  /** How many fingers there are. */
  count: number;
  /** The point between them, from the left. */
  x: number;
  /** The point between them, from the top. */
  y: number;
  /** How far the first two are from each other. */
  far: number;
}

/** What a pinch began with, or went on from after a finger came or went. */
interface PinchStart extends Reading {
  /** How the picture was zoomed. */
  scale: number;
  /** How far the picture was moved to the right. */
  left: number;
  /** How far the picture was moved down. */
  top: number;
}

/** What two fingers need to know of the root and of the other gestures. */
interface PinchParts extends Pick<HomeZoomOptions, "isOn" | "onChange" | "onSmall"> {
  /** The picture that is zoomed. */
  closer: Closer;
  /** Finds the place of a touch on the root. */
  spotOf(touch: Touch): Spot;
  /** Ends whatever one finger was doing. */
  onGrab(): void;
}

/** Two fingers on the picture: the point between them stays under them. */
export interface Pinch {
  /** Whether the fingers are on the picture. */
  isHeld(): boolean;
  /** The touch events it wants from the root. */
  readonly listeners: Listeners;
}

/**
 * Creates the pinch. The fingers lie on different rooms, each with a target of its own, so all fingers that began anywhere in the root
 * count.
 */
export function createPinch(
  root: HTMLElement,
  { closer, isOn, onChange, onGrab, onSmall, spotOf }: PinchParts,
): Pinch {
  let isHeld = false;
  let start: PinchStart | undefined;
  /** The last places of the point between the fingers. */
  let trail: [x: number, y: number, time: number][] = [];

  /** The fingers that are for the picture, not for a control over it. */
  const fingersOf = (event: TouchEvent): Touch[] =>
    [...event.touches].filter(({ target }) => root.contains(target as Node) && !isApart(target));

  /** Reads where the fingers are now. */
  const read = (fingers: readonly Touch[]): Reading => {
    const spots = fingers.map(spotOf);
    const [first, second] = spots;
    return {
      count: spots.length,
      x: spots.reduce((sum, spot) => sum + spot[0], 0) / spots.length,
      y: spots.reduce((sum, spot) => sum + spot[1], 0) / spots.length,
      far: first && second ? Math.hypot(first[0] - second[0], first[1] - second[1]) : 0,
    };
  };

  /** Begins to count from where the fingers and the picture are now. */
  const anchor = (fingers: readonly Touch[]): void => {
    closer.stop();
    const { scale, x, y } = closer.now();
    start = { ...read(fingers), scale, left: x, top: y };
    trail = [];
  };

  /** Keeps the page from scrolling and zooming under the fingers. */
  const claim = (event: TouchEvent): void => {
    if (event.cancelable) event.preventDefault();
  };

  /** Two fingers take the picture. */
  const onTouchStart = (event: TouchEvent): void => {
    const fingers = fingersOf(event);
    if (fingers.length < 2 || !isOn()) return;
    claim(event);
    if (!isHeld) {
      isHeld = true;
      onGrab();
    }
    anchor(fingers);
    onChange();
  };

  /** The picture follows the fingers. A finger that came or went only changes where to count from. */
  const onTouchMove = (event: TouchEvent): void => {
    if (!isHeld || !start) return;
    claim(event);
    const fingers = fingersOf(event);
    if (fingers.length !== start.count) {
      if (fingers.length) anchor(fingers);
      return;
    }
    const now = read(fingers);
    const scale = withResistance(
      start.count > 1 ? (start.scale * now.far) / Math.max(1, start.far) : start.scale,
    );
    const share = scale / start.scale;
    trail.push([now.x, now.y, event.timeStamp]);
    if (trail.length > 8) trail.shift();
    closer.pinch(scale, [now.x + (start.left - start.x) * share, now.y + (start.top - start.y) * share]);
  };

  /** The last finger lets go: the picture runs on, or the room is left. */
  const onTouchEnd = (event: TouchEvent): void => {
    if (!isHeld) return;
    const fingers = fingersOf(event);
    if (fingers.length) return anchor(fingers);
    isHeld = false;
    start = undefined;
    const { scale } = closer.now();
    if (scale < SMALL && onSmall()) return closer.reset();
    const canGlide = scale > 1 && scale <= MOST;
    closer.release(canGlide ? speedAt(trail, event.timeStamp) : [0, 0]);
  };

  const firm = { passive: false };
  const pinch: Pinch = {
    isHeld: () => isHeld,
    listeners: [
      ["touchstart", onTouchStart as EventListener, firm],
      ["touchmove", onTouchMove as EventListener, firm],
      ["touchend", onTouchEnd as EventListener],
      ["touchcancel", onTouchEnd as EventListener],
    ],
  };
  return pinch;
}

/** Lets a scale go past both ends, but less and less. */
function withResistance(scale: number): number {
  if (scale < 1) return 1 + resist(scale - 1, 0.35);
  return scale > MOST ? MOST + resist(scale - MOST, 0.8) : scale;
}

/** The speed of the last places in pixels per second, none when the fingers had come to rest. */
function speedAt(trail: readonly (readonly [number, number, number])[], time: number): Spot {
  const last = trail[trail.length - 1];
  const first = last && trail.find((one) => last[2] - one[2] < LAST_PART);
  if (!first || time - last[2] >= RESTED) return [0, 0];
  const seconds = Math.max(1, last[2] - first[2]) / 1000;
  return [(last[0] - first[0]) / seconds, (last[1] - first[1]) / seconds];
}
