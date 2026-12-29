import { attachDrag } from "../../gestures/index.tsx";
import { isForControl } from "../press-targets.ts";
import { createCloser } from "./closer.ts";
import { createZoomKeys } from "./keys.ts";
import { createPinch } from "./pinch.ts";
import { createTaps } from "./taps.ts";
import type { HomeZoom, HomeZoomOptions, Listeners, Spot } from "./types.ts";
import { createWheel } from "./wheel.ts";

/** How close two taps bring the house. */
const TAPPED = 2.2;

/**
 * Lets the house be brought closer. One finger pans only once the picture is closer: until then it turns the house or scrolls the page,
 * as without this module.
 */
export function attachHomeZoom(root: HTMLElement, options: HomeZoomOptions): HomeZoom {
  const { isOn, onChange, onGrab, onSmall } = options;
  const closer = createCloser(root, onChange);

  /** Finds the place of an event on the root. */
  const spotOf = (event: Pick<MouseEvent, "clientX" | "clientY">): Spot => {
    const box = root.getBoundingClientRect();
    return [event.clientX - box.x, event.clientY - box.y];
  };

  const pinch = createPinch(root, {
    closer,
    isOn,
    onChange,
    onSmall,
    spotOf,
    onGrab() {
      pan.cancel();
      onGrab();
    },
  });

  let grabbed: Spot = [0, 0];
  const pan = attachDrag(root, {
    canStart: (event) => closer.isCloser() && !pinch.isHeld() && !isForControl(event.target, root),
    onStart() {
      closer.stopMoving();
      const { x, y } = closer.now();
      grabbed = [x, y];
      root.dataset.dragging = "";
    },
    onMove(way) {
      closer.push([grabbed[0] + way.x, grabbed[1] + way.y]);
    },
    onEnd({ vx, vy }) {
      delete root.dataset.dragging;
      if (!pinch.isHeld()) closer.glide([vx, vy]);
    },
  });

  /** Two taps bring the house closer, and back again. */
  const onTwice = (spot: Spot): void => {
    if (closer.isCloser()) closer.reset();
    else closer.by(TAPPED, spot);
  };

  const listeners: Listeners = [
    ...pinch.listeners,
    ...createTaps(root, { isOn, onTwice, spotOf }),
    ...createWheel(root, { closer, isOn, spotOf }),
    ...createZoomKeys(closer, isOn),
  ];
  for (const [type, listener, how] of listeners) root.addEventListener(type, listener, how);

  const zoom: HomeZoom = {
    springs: closer.springs,
    get isHeld() {
      return pinch.isHeld();
    },
    get goal() {
      return closer.goal();
    },
    now: closer.now,
    by: (factor, at = closer.middle()) => closer.by(factor, at),
    reset: closer.reset,
    destroy() {
      pan.destroy();
      closer.stop();
      for (const [type, listener, how] of listeners) root.removeEventListener(type, listener, how);
    },
  };
  return zoom;
}
