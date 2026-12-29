import { attachWheelPull, clamp, isWheelStep, wheelPixels } from "../gestures/index.tsx";
import { letGo } from "./let-go.ts";
import type { CardMotion } from "./let-go.ts";
import { ARMED, pulled } from "./pull-way.ts";
import { hasRoomInside, isAtTop } from "./scrollers.ts";

/** A pause this long begins a new turn of the wheel, in ms. */
const NEW_TURN = 400;
/** The wheel has stopped after this long: longer for steps than for a trackpad. */
const QUIET_STEPS = 320;
const QUIET = 140;

/** The wheel over a card, see `attachWheel`. */
export interface Wheel {
  /** Ends the wait for a wheel that has stopped: something else moves the card now. */
  cancelWait(): void;
  /** Removes the listeners and the wait. */
  destroy(): void;
}

/**
 * Lets the wheel pull the card, and carry it back up while the layer is in front. Where it arrives the same turn goes on as a scroll.
 */
export function attachWheel(motion: CardMotion): Wheel {
  const { parts, place, positions, refresh } = motion;
  const { view } = parts;
  /** When the wheel turned last. */
  let turnedAt = -1000;
  /** Whether a list in the layer has this turn. */
  let isInner = false;
  let quiet: ReturnType<typeof setTimeout> | undefined;

  /** Puts the card to a place, with a spring between the steps of a mouse wheel. */
  const moveTo = (next: number, isStep: boolean): void => {
    if (isStep) return place.fly(next);
    place.stop();
    place.put(next);
  };

  const releasePull = attachWheelPull(view, {
    canPull: (event) => !refresh.isBusy() && !place.isFront() && refresh.canRefresh() && isAtTop(view, event),
    onPull(way, isStep) {
      place.showRing(true);
      place.hold();
      moveTo(-pulled(way), isStep);
      refresh.arm(way >= ARMED);
    },
    onEnd() {
      if (refresh.disarm()) refresh.start(0);
      else place.fly(0, 0);
    },
  });

  /** Carries the card back up by one event of the wheel. */
  const carry = (event: WheelEvent, isStep: boolean): void => {
    clearTimeout(quiet);
    const from = place.isMoving() && isStep ? place.target() : place.now();
    const next = clamp(from + wheelPixels(event), -place.sizes().away, 0);
    if (next === 0) return positions.go(positions.ask("rest") ? "rest" : "back");
    moveTo(next, isStep);
    quiet = setTimeout(() => letGo(motion, 0), isStep ? QUIET_STEPS : QUIET);
  };

  /** Takes a turn of the wheel while the layer is in front; else it only ends a flight. */
  const wheel = (event: WheelEvent): void => {
    if (!place.isFront()) return place.yieldToScroll();
    const isSideways = Math.abs(event.deltaX) > Math.abs(event.deltaY);
    // Zoom, and what somebody else has used, are not ours either.
    if (event.ctrlKey || event.defaultPrevented || isSideways) return;
    const gap = event.timeStamp - turnedAt;
    const isStep = isWheelStep(event, gap);
    turnedAt = event.timeStamp;
    // What a turn does is decided when it begins: a list in the layer that can still go that way scrolls.
    if (gap > NEW_TURN) isInner = hasRoomInside(view, event);
    if (isInner) return;
    event.preventDefault();
    // On its way back: what is left of the momentum does not hold it.
    if (positions.now() === "back") carry(event, isStep);
  };
  view.addEventListener("wheel", wheel, { passive: false });

  const controls: Wheel = {
    cancelWait: () => clearTimeout(quiet),
    destroy() {
      releasePull();
      clearTimeout(quiet);
      view.removeEventListener("wheel", wheel);
    },
  };
  return controls;
}
