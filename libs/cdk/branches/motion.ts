import { prefersStill } from "../effects/loop.ts";
import { moveOn, moving, put } from "../effects/moving.ts";
import type { Moving } from "../effects/moving.ts";

/** How a value is pulled to its goal and how it is held back. */
export interface Pull {
  /** Strength of the pull towards the goal. */
  stiffness: number;
  /** Strength of the brake on the way there. */
  damping: number;
}

/** One number on its way: a place, a size, or how much of something is seen. */
export interface Value extends Moving {
  /** Seconds before it starts to move. */
  wait: number;
  /** How near it has to come to its goal to stand still. */
  precision: number;
  /** Called once, when the goal is reached. */
  onRest?: (() => void) | undefined;
}

/** How a value travels, where it is not the usual way. */
export interface Travel {
  /** How it is pulled to its goal. @default PLACE */
  pull?: Pull;
  /** Milliseconds before it starts to move. @default 0 */
  wait?: number;
  /** Called once, when the goal is reached. */
  onRest?: () => void;
}

/** Takes a value to a goal, on its way or at once. */
export type Move = (value: Value, to: number, travel?: Travel) => void;

/** All values that move, driven by one loop. */
export interface Motion {
  /** Lets a value go to its goal, at once for somebody who wants no motion. */
  go: Move;
  /** Puts a value somewhere and forgets where it was going. What would have followed does not. */
  set: Move;
  /** Stops values where they are, for something that is no longer drawn. */
  stop: (...values: Value[]) => void;
  /** Tells whether a value has not reached its goal. */
  isMoving: (value: Value) => boolean;
  /** Moves everything on by some seconds. Returns whether something still moves. */
  step: (seconds: number) => boolean;
  /** Stops everything, at the end of the graph. */
  clear: () => void;
}

/** Pull and brake from how fast something swings and how much it is held back; `1` never passes its goal. */
export const spring = (speed: number, hold = 1): Pull => ({
  stiffness: speed * speed,
  damping: 2 * hold * speed,
});

/** How things go to another place, unless something else is said. */
export const PLACE = spring(24);

/** Creates a value that stands still. */
export const valueAt = (at: number, precision = 0.1): Value => ({
  ...moving(at, PLACE.stiffness, PLACE.damping),
  wait: 0,
  precision,
});

/** Creates the motion of one graph, with nothing in it yet. */
export function createMotion(): Motion {
  const active = new Set<Value>();
  const motion: Motion = {
    go(value, to, { pull = PLACE, wait = 0, onRest } = {}) {
      if (prefersStill() || (value.at === to && !value.speed)) {
        motion.set(value, to);
        return onRest?.();
      }
      Object.assign(value, pull, { to, wait: wait / 1000, onRest });
      active.add(value);
    },
    set(value, at) {
      put(value, at);
      value.wait = 0;
      value.onRest = undefined;
      active.delete(value);
    },
    stop(...values) {
      for (const value of values) active.delete(value);
    },
    isMoving: (value) => active.has(value),
    step(seconds) {
      for (const value of active) {
        if (value.wait > 0) value.wait -= seconds;
        if (value.wait > 0 || moveOn(value, seconds, value.precision)) continue;
        active.delete(value);
        value.onRest?.();
      }
      return active.size > 0;
    },
    clear: () => active.clear(),
  };
  return motion;
}

/** The number at some share of the way from one to another. */
export const mix = (from: number, to: number, share: number): number => from + (to - from) * share;
