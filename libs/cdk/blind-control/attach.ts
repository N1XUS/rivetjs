// A window with a blind. Reads its parts by attribute, so any markup works:
//   [data-blind-window]          sideways: the slats tilt; needs `touch-action: pan-y`
//     [data-blind-rail]          up and down: the blind goes; needs `touch-action: none`
// A finger lifts the blind only by its rail: the window is large, and a scroll that starts on it belongs to the page. A mouse scrolls with
// its wheel, so it may pull anywhere.
import { attachDrag, clamp, directionOf, isSideways, springValue, targetOf, tick, type Gesture } from "../gestures/index.tsx";

export interface BlindControlOptions {
  /** How far the blind is open, 0 to 1, when a pull begins. */
  level: () => number;
  /** How far the slats are shut, 0 to 1. */
  tilt: number;
  /** The way of the rail from open to closed, in pixels. */
  travel: () => number;
  isDisabled?: boolean;
  /** Without slats there is nothing to tilt. */
  hasTilt?: boolean;
  onLevel?: (level: number) => void;
  onLevelEnd?: (level: number) => void;
  /** With every frame of a tilt, also while it settles. */
  drawTilt: (tilt: number) => void;
  onTilt?: (tilt: number) => void;
  /** The slats stand still, on a quarter. */
  onTiltEnd?: (tilt: number) => void;
}

export interface BlindControlController extends Gesture {
  /** Turns the slats there. Someone else set it, or a key. */
  tiltTo(tilt: number): void;
}

/** Pixels sideways from shut to flat. */
const TURN = 150;
const STOPS = 4;

const controllers = new WeakMap<HTMLElement, BlindControlController>();

export function attachBlindControl(pane: HTMLElement, options: BlindControlOptions): BlindControlController {
  const existing = controllers.get(pane);
  if (existing) return existing;
  let hasRail = false;
  let isTilt = false;
  let isTilting = false;
  let level = 0;
  let from = 0;
  let goal = options.tilt;
  const slats = springValue(options.tilt, { precision: 0.004, draw: options.drawTilt });
  const tell = (tilt: number): void => {
    if (tilt === goal) return;
    goal = tilt;
    options.onTilt?.(tilt);
  };
  const gesture = attachDrag(pane, {
    threshold: 4,
    canStart(event) {
      hasRail = event.pointerType === "mouse" || !!targetOf(event)?.closest("[data-blind-rail]");
      return !options.isDisabled;
    },
    canDrag(dx, dy) {
      isTilt = isSideways(dx, dy);
      return isTilt ? options.hasTilt !== false : hasRail;
    },
    onStart() {
      from = isTilt ? slats.get() : options.level();
      level = from;
      isTilting = isTilt;
      if (isTilt) slats.stop();
      else pane.setAttribute("data-held", "");
    },
    onMove({ x, y }) {
      if (isTilt) {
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
      isTilting = false;
      if (!isTilt) return options.onLevelEnd?.(level);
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
      if (tilt === goal || isTilting) return;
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
