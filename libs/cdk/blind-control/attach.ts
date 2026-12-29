// A window with a blind. A finger lifts the blind only by its rail, because a scroll that starts on the window belongs to the page. A mouse
// scrolls with its wheel, so it may pull anywhere.
import {
  attachDrag,
  clamp,
  controlIn,
  directionOf,
  isSideways,
  springValue,
  targetOf,
  tick,
  type Gesture,
} from "../gestures/index.tsx";

/** What the window asks its component for, and what it tells it. */
export interface BlindControlOptions {
  /** How far the blind is open, 0 to 1, when a pull begins. */
  level: () => number;
  /** How far the slats are shut, 0 to 1. */
  tilt: number;
  /** The way of the rail from open to closed, in pixels. */
  travel: () => number;
  /** Whether pulls and tilts do nothing. */
  isDisabled?: boolean;
  /** Without slats there is nothing to tilt. */
  hasTilt?: boolean;
  /** Called with every step of a pull. */
  onLevel?: (level: number) => void;
  /** Called once when the hand lets go of the rail. */
  onLevelEnd?: (level: number) => void;
  /** With every frame of a tilt, also while it settles. */
  drawTilt: (tilt: number) => void;
  /** Called while the hand turns the slats, and with the quarter where they will stop. */
  onTilt?: (tilt: number) => void;
  /** The hand let go of the slats: they go to this quarter. */
  onTiltEnd?: (tilt: number) => void;
}

/** What a component does with its window. */
export interface BlindControlController extends Gesture {
  /** Turns the slats there. Someone else set it, or a key. */
  tiltTo(tilt: number): void;
}

/** Pixels sideways from shut to flat. */
const TURN = 150;
/** The slats stop at quarters. */
const STOPS = 4;

const controllers = new WeakMap<HTMLElement, BlindControlController>();

/** Lets a hand pull the blind and tilt its slats. `pane` is the window, `[data-blind-rail]` in it is the rail. */
export function attachBlindControl(pane: HTMLElement, options: BlindControlOptions): BlindControlController {
  const existing = controllers.get(pane);
  if (existing) return existing;
  /** The press: whether it may pull, and what it turned out to be. */
  const hand = { hasRail: false, isTilt: false, isTilting: false };
  /** Where the hand began, and the level it has reached. */
  let from = 0;
  let level = 0;
  /** The tilt that was said last. */
  let goal = options.tilt;
  const slats = springValue(options.tilt, { precision: 0.004, draw: options.drawTilt });
  /** Says a tilt that was not said before. */
  const tell = (tilt: number): void => {
    if (tilt === goal) return;
    goal = tilt;
    options.onTilt?.(tilt);
  };
  const gesture = attachDrag(pane, {
    threshold: 4,
    canStart(event) {
      hand.hasRail = event.pointerType === "mouse" || !!targetOf(event)?.closest("[data-blind-rail]");
      return !options.isDisabled && !controlIn(targetOf(event), pane);
    },
    canDrag(dx, dy) {
      hand.isTilt = isSideways(dx, dy);
      return hand.isTilt ? options.hasTilt !== false : hand.hasRail;
    },
    onStart() {
      from = hand.isTilt ? slats.get() : options.level();
      level = from;
      hand.isTilting = hand.isTilt;
      if (hand.isTilt) slats.stop();
      else pane.setAttribute("data-held", "");
    },
    onMove({ x, y }) {
      if (hand.isTilt) {
        const tilt = clamp(from + (x * directionOf(pane)) / TURN, 0, 1);
        slats.set(tilt);
        return tell(tilt);
      }
      const next = clamp(from - y / options.travel(), 0, 1);
      if (next === level) return;
      if (next === 0 || next === 1) tick(8);
      level = next;
      options.onLevel?.(next);
    },
    onEnd({ vx, isCancelled }) {
      pane.removeAttribute("data-held");
      hand.isTilting = false;
      if (!hand.isTilt) return options.onLevelEnd?.(level);
      const speed = isCancelled ? 0 : vx * directionOf(pane);
      const stop = clamp(Math.round((slats.get() + speed / 900) * STOPS) / STOPS, 0, 1);
      slats.to(stop, { velocity: speed / TURN, stiffness: 180, damping: 19 });
      tell(stop);
      options.onTiltEnd?.(stop);
    },
  });
  const self: BlindControlController = {
    press: gesture.press,
    cancel: gesture.cancel,
    tiltTo(tilt) {
      // What a finger said comes back from whoever holds the value.
      if (tilt === goal || hand.isTilting) return;
      goal = tilt;
      slats.to(tilt, { stiffness: 180, damping: 19 });
    },
    destroy() {
      gesture.destroy();
      slats.stop();
      controllers.delete(pane);
    },
  };
  controllers.set(pane, self);
  return self;
}
