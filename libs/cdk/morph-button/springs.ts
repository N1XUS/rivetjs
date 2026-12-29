import { clamp } from "../gestures/index.tsx";

/** One part of the way of a number: where it goes, and when it begins to. */
export interface Leg {
  /** The value it goes to and rests at. */
  to: number;
  /** When it begins, in milliseconds from now. @default 0 */
  at?: number;
  /** How hard it pulls towards the target. @default 380 */
  stiffness?: number;
  /** Brake of the spring; less of it swings. @default 32 */
  damping?: number;
  /** Speed it gets when the leg begins, in units per second. */
  kick?: number;
}

/** Frames per second of the keyframes. */
export const RATE = 60;
/** The springs are computed in smaller steps than they are drawn. */
const STEPS = 4;
/** Four seconds. */
const LONGEST = 240;

/** The planned way of one number, frame by frame. */
interface Way {
  /** What it goes to, one after the other. */
  legs: Leg[];
  /** Its value at every frame, the last one is its target. */
  values: number[];
  /** Its speed at every frame, in units per second. */
  speeds: number[];
}

/** A number on its way while the plan is made. */
interface Walker {
  /** The way that is being written. */
  way: Way;
  /** Which leg it is on. */
  turn: number;
  /** Where it is at this step. */
  value: number;
  /** How fast it is at this step. */
  speed: number;
  /** What counts as one unit: a pixel, or a hundredth of a share. */
  unit: number;
}

/** Several numbers that go to new places in one change. */
export interface Springs<K extends string> {
  /** Gives all numbers, `frame` frames after the start. */
  read(frame: number): Record<K, number>;
  /** Puts numbers somewhere, with a speed or at rest. */
  set(values: Partial<Record<K, number>>, speeds?: Partial<Record<K, number>>): void;
  /** Plans on from where everything is at `frame` of the last plan. Returns the number of frames. */
  plan(frame: number, next: Partial<Record<K, Leg>>, atLeast: number): number;
}

/**
 * Several numbers on springs that are computed ahead of time, so that one change can be handed to the browser as keyframes. `fine` names
 * the numbers that go from 0 to 1; the others are pixels.
 */
export function createSprings<K extends string>(initial: Record<K, number>, fine: readonly K[]): Springs<K> {
  const names = Object.keys(initial) as K[];
  const ways = {} as Record<K, Way>;
  for (const name of names) ways[name] = restingAt(initial[name]);

  const springs: Springs<K> = {
    read(frame) {
      const result = {} as Record<K, number>;
      for (const name of names) result[name] = valueAt(ways[name].values, frame);
      return result;
    },
    set(values, speeds = {}) {
      for (const name of names)
        if (values[name] !== undefined) ways[name] = restingAt(values[name]!, speeds[name]);
    },
    plan(frame, next, atLeast) {
      const walkers = names.map((name): Walker => {
        const last = ways[name];
        const legs = legsFrom(last, frame, next[name]);
        ways[name] = { legs, values: [], speeds: [] };
        return {
          way: ways[name],
          turn: 0,
          value: valueAt(last.values, frame),
          speed: valueAt(last.speeds, frame),
          unit: fine.includes(name) ? 0.01 : 1,
        };
      });
      for (let i = 0; i < LONGEST; i++) {
        for (const walker of walkers) walkOneFrame(walker, i);
        if (i >= atLeast && walkers.every(isAtRest)) break;
      }
      for (const { way } of walkers) {
        way.values.push(way.legs.at(-1)!.to);
        way.speeds.push(0);
      }
      return walkers[0]!.way.values.length - 1;
    },
  };
  return springs;
}

/** A way that is over: the number stays where it is, or has only a speed for the next plan. */
const restingAt = (value: number, speed = 0): Way => ({
  legs: [{ to: value }],
  values: [value],
  speeds: [speed],
});

/** Reads a list between two of its frames; past the ends it stays on the first and last one. */
function valueAt(list: readonly number[], frame: number): number {
  const index = clamp(frame, 0, list.length - 1);
  const low = Math.floor(index);
  const from = list[low]!;
  return from + ((list[low + 1] ?? from) - from) * (index - low);
}

/** The target a number has right now goes on until the new one begins. */
function legsFrom(last: Way, frame: number, next: Leg | undefined): Leg[] {
  const now = (frame / RATE) * 1000;
  const present = last.legs.filter((leg) => (leg.at ?? 0) <= now).at(-1) ?? { to: last.values[0]! };
  const first: Leg = { ...present, at: 0, kick: undefined };
  return next ? [first, next] : [first];
}

/** Writes down where a number is and moves it on by one frame. */
function walkOneFrame(walker: Walker, frame: number): void {
  const { way } = walker;
  way.values.push(walker.value);
  way.speeds.push(walker.speed);
  for (let step = 0; step < STEPS; step++) {
    const now = (frame / RATE) * 1000 + (step * 1000) / RATE / STEPS;
    const coming = way.legs[walker.turn + 1];
    if (coming && (coming.at ?? 0) <= now) {
      walker.turn++;
      walker.speed = coming.kick ?? walker.speed;
    }
    const { to, stiffness = 380, damping = 32 } = way.legs[walker.turn]!;
    const pull = -stiffness * (walker.value - to) - damping * walker.speed;
    walker.speed += pull / (RATE * STEPS);
    walker.value += walker.speed / (RATE * STEPS);
  }
}

/** Tells whether a number has arrived at its last target and stands. */
function isAtRest({ way, turn, value, speed, unit }: Walker): boolean {
  const isOnLastLeg = turn === way.legs.length - 1;
  const isThere = Math.abs(value - way.legs[turn]!.to) <= 0.15 * unit;
  return isOnLastLeg && isThere && Math.abs(speed) <= 4 * unit;
}
