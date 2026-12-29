import { isEditable } from "../../gestures/index.tsx";
import { isApart } from "../press-targets.ts";
import type { Closer } from "./closer.ts";
import type { Listeners } from "./types.ts";

/** How much closer one press of a key brings the house. */
const STEP = 1.5;

/** Hears + and - to go closer and farther, 0 and Escape to go back. */
export function createZoomKeys(closer: Closer, isOn: () => boolean): Listeners {
  /** Whether a key means something for the zoom now. */
  const isForZoom = ({ key }: KeyboardEvent): boolean =>
    key === "Escape" ? closer.isCloser() : /^[-+=0]$/.test(key);

  /** Zooms, unless the key is for the page, for a field or for a control of the app. */
  const onKey = (event: KeyboardEvent): void => {
    if (event.defaultPrevented || !isOn() || event.metaKey || event.ctrlKey || event.altKey) return;
    if (isApart(event.target) || isEditable(event.target) || !isForZoom(event)) return;
    event.preventDefault();
    if (event.key === "Escape" || event.key === "0") closer.reset();
    else closer.by(event.key === "-" ? 1 / STEP : STEP, closer.middle());
  };

  // Escape is heard before the page and the room hear it: first the zoom goes, then the room.
  return [["keydown", onKey as EventListener, { capture: true }]];
}
