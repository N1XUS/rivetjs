import { clamp, springSamples } from "../gestures/index.tsx";
import { dialAngle, dialSteps, SWEEP, type DialRange } from "./scale.ts";

/** After a flick only friction slows the dial, until this many degrees per second. Then it goes to a step. */
const SLOW = 45;
/** How fast friction takes the speed away, per second. */
const FRICTION = 2.6;

/** The way of a dial after a flick, and where it ends. */
export interface DialFlight {
  /** The step the dial comes to rest on. */
  index: number;
  /** Degrees from the first mark, 60 of them for a second. */
  samples: number[];
}

/** Works out the whole way after a flick: friction, then a spring to the nearest step. `speed` in degrees per second. */
export function dialFlight(from: number, speed: number, range: DialRange): DialFlight {
  let value = from;
  let velocity = speed;
  const samples = [from];
  while (Math.abs(velocity) >= SLOW && value >= 0 && value <= SWEEP) {
    velocity *= Math.exp(-FRICTION / 60);
    value += velocity / 60;
    samples.push(value);
  }
  const isPast = value < 0 || value > SWEEP;
  const index = clamp(Math.round((value + velocity * 0.07) / dialAngle(1, range)), 0, dialSteps(range));
  const rest = springSamples(value, dialAngle(index, range), {
    velocity,
    stiffness: 260,
    damping: isPast ? 22 : 27,
    precision: 0.1,
  });
  return { index, samples: samples.concat(rest.slice(1)) };
}
