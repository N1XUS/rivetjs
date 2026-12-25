// The numbers of a scene change. Every size, place and opacity has a spring of its own, with its own feel, so nothing moves in
// lockstep. All springs are computed when the change starts; the value and the speed at any moment are read from the samples.
import { clamp, springSamples } from "../gestures/index.tsx";

/** A value and its speed per second. */
export type Num = readonly [value: number, speed: number];

/** `[stiffness, damping]` when the value grows and when it shrinks, and the smallest difference that matters. */
const FEELS = {
  /** Size of a shape: loose when it opens, tight when it closes. */
  width: [230, 20, 300, 29, 0.3],
  height: [185, 19, 360, 32, 0.3],
  /** Place of a shape. */
  shape: [230, 21, 230, 21, 0.3],
  radius: [260, 30, 260, 30, 0.3],
  /** Place of what is inside. */
  x: [280, 25, 280, 25, 0.3],
  y: [250, 23, 250, 23, 0.3],
  scale: [280, 26, 280, 26, 0.01],
  opacity: [260, 32, 900, 60, 0.02],
  /** Something with no counterpart in the next scene. Gone before the closing shape reaches it. */
  leaving: [260, 32, 1600, 80, 0.02],
  /** A picture under the one that takes its place: it stays until it is covered. */
  covered: [260, 32, 900, 60, 0.02],
  /** Things grow into place when they arrive. */
  arrival: [330, 19, 420, 38, 0.01],
} as const;
export type Feel = keyof typeof FEELS;

export interface Track {
  from: number;
  speed: number;
  to: number;
  feel: Feel;
  /** Frames before it starts. */
  delay: number;
  samples?: readonly number[];
}

export type Read = (track: Track) => number;

export const track = (feel: Feel, [from, speed]: Num, to: number, delay = 0): Track => ({ feel, from, speed, to, delay });

/** Frames per millisecond. */
export const RATE = 0.06;

/** Computes the spring. Returns the frame at which it rests. */
export function compute(item: Track): number {
  if (item.from === item.to && item.speed === 0) {
    item.samples = [item.to];
    return 0;
  }
  const feel = FEELS[item.feel];
  const [stiffness, damping] = item.to >= item.from ? [feel[0], feel[1]] : [feel[2], feel[3]];
  item.samples = springSamples(item.from, item.to, { velocity: item.speed, stiffness, damping, precision: feel[4] });
  return item.delay + item.samples.length - 1;
}

/** The value at a frame, which may lie between two samples. */
export function sample({ samples, delay, to }: Track, frame: number): number {
  if (!samples) return to;
  const last = samples.length - 1;
  const at = clamp(frame - delay, 0, last);
  const index = Math.floor(at);
  if (index >= last) return samples[last]!;
  return samples[index]! + (samples[index + 1]! - samples[index]!) * (at - index);
}

/** The value while a finger holds the change at `share` of the way. What leaves is gone before what comes is there. */
export function held({ feel, from, to }: Track, share: number): number {
  if (feel === "covered") return share < 1 ? from : to;
  const isFade = feel === "opacity" || feel === "leaving" || feel === "arrival";
  return from + (to - from) * (isFade ? clamp(share * 1.6 - (to > from ? 0.6 : 0), 0, 1) : share);
}

/* Arithmetic on values that carry their speed. */
export const still = (value: number): Num => [value, 0];
export const plus = (a: Num, b: Num, factor = 1): Num => [a[0] + b[0] * factor, a[1] + b[1] * factor];
export const times = (a: Num, factor: number): Num => [a[0] * factor, a[1] * factor];
