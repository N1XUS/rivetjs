// A number a finger can hold and a spring can carry on with. The whole flight of the spring is computed when it starts:
// - with `pose` it is handed to the browser as keyframes (Web Animations), which run off the main thread, at the full rate
//   of the display, and keep running while the page is busy;
// - with `draw` it is drawn on every frame, for things keyframes cannot say (text, attributes, many elements).
// The value at any moment is known from the samples, so a finger can catch it in flight, and the next spring takes over its
// speed.
import { clamp, reducesMotion } from "./utils.ts";

const FRAME = 1000 / 60;

/** Styles for elements at one value: `[[element, { transform, opacity }]]`, the same elements for every value. */
export type Pose = (value: number, ms: number) => readonly (readonly [HTMLElement | SVGElement, Readonly<Record<string, string | number>>])[];

export interface SpringOptions {
  /** Speed at the start, in units per second. Left out, the speed the value has at this moment. */
  velocity?: number;
  /** Pull towards the target. @default 320 */
  stiffness?: number;
  /** Brake. Below `2 * sqrt(stiffness)` the value swings past its target. @default 32 */
  damping?: number;
  /**
   * A flight computed elsewhere, 60 values a second from the present value to `target`: friction before the spring, a throw. The
   * other numbers are not used then.
   */
  samples?: readonly number[];
  /** The value arrived. Not called when something else took over. */
  onRest?: () => void;
}

export interface SpringValueOptions {
  /** Written while a finger holds the value; played as keyframes when it is let go. */
  pose?: Pose;
  /** Called with every value a finger sets and with the last one; without `pose`, on every frame. */
  draw?: (value: number) => void;
  /**
   * Called with every value, also on every frame while keyframes play. It runs on the main thread, so give it only when something
   * outside has to know: a progress variable, a callback of the app.
   */
  follow?: (value: number) => void;
  /**
   * The pose has other styles than `transform` and `opacity`, and all of them have to be seen at the same moment. Safari plays
   * transforms on another thread, a frame or two ahead of a `clip-path`; with this it plays all of them together.
   */
  isTogether?: boolean;
  /** Differences below this do not matter. `1` for pixels, `0.01` for a share of 0 to 1. @default 1 */
  precision?: number;
}

export interface SpringValue {
  /** Where it is seen: while keyframes play, the value of the next picture. */
  get(): number;
  /** The value in `ms` milliseconds from now, if nothing changes. */
  at(ms: number): number;
  /** Units per second, at this moment. */
  velocity(): number;
  /** Puts the value somewhere, at once. */
  set(value: number): void;
  to(target: number, options?: SpringOptions): void;
  /** Stays where it is. */
  stop(): void;
  readonly isMoving: boolean;
}

/** A straight line. WebKit does not hand an animation with a `linear()` of points to its compositor. */
const TOGETHER = "linear(0, 0.5, 1)";
/** Samples per millisecond. */
const RATE = 0.06;
const STEPS = 4;
/** Four seconds. A spring that needs longer has no brake. */
const LONGEST = 240;

/** Every 60th of a second of a spring from `from` to `target`. The last sample is exactly the target. */
export function springSamples(
  from: number,
  target: number,
  options: { velocity?: number; stiffness?: number; damping?: number; precision?: number } = {},
): number[] {
  const { stiffness = 320, damping = 32, precision = 1 } = options;
  let velocity = options.velocity ?? 0;
  let value = from;
  const samples = [from];
  const step = RATE * 1000 * STEPS;
  for (let i = 0; i < LONGEST; i++) {
    for (let j = 0; j < STEPS; j++) {
      velocity += (-stiffness * (value - target) - damping * velocity) / step;
      value += velocity / step;
    }
    if (Math.abs(velocity) < 8 * precision && Math.abs(value - target) < 0.3 * precision) break;
    samples.push(value);
  }
  samples.push(target);
  return samples;
}

/** A spring from 0 to 1 as samples at 60 per second, to build keyframes of your own. */
export const springCurve = (stiffness = 260, damping = 30): number[] => springSamples(0, 1, { stiffness, damping, precision: 0.01 });

/** How long samples play, in milliseconds. */
export const samplesDuration = (samples: readonly number[]): number => (samples.length - 1) / RATE;

/**
 * What `animate()` takes for frames that wait first: they stand on the first picture for `wait` milliseconds and then play for
 * `duration`. The wait is part of the way, because Safari starts an animation with a `delay` from the thread of the page, and a busy
 * page holds it back. An easing goes into the frames, not into the options.
 */
export const waitFirst = (frames: readonly Keyframe[], duration: number, wait: number): [frames: Keyframe[], options: KeyframeAnimationOptions] =>
  wait > 0
    ? [[{ ...frames[0], easing: "linear", offset: 0 }, { ...frames[0], offset: wait / (wait + duration) }, ...frames.slice(1)], { duration: wait + duration }]
    : [[...frames], { duration }];

interface Flight {
  start: number;
  samples: readonly number[];
  target: number;
  animations: Animation[];
}

export function springValue(initial: number, options: SpringValueOptions): SpringValue {
  const { pose, draw, follow, isTogether, precision = 1 } = options;
  let rest = initial;
  let flight: Flight | undefined;
  let frame = 0;

  const sampleAt = (run: Flight, ms: number): number => {
    const last = run.samples.length - 1;
    const position = clamp(ms * RATE, 0, last);
    const index = Math.floor(position);
    if (index >= last) return run.target;
    return run.samples[index]! + (run.samples[index + 1]! - run.samples[index]!) * (position - index);
  };
  /**
   * How long a flight has been on its way. Keyframes begin with the next picture, and a busy page makes that one late: they are asked for
   * their own start.
   */
  const passed = ({ animations: [first], start }: Flight): number => {
    if (!first) return performance.now() - start;
    return typeof first.startTime === "number" ? performance.now() - first.startTime : Number(first.currentTime ?? 0);
  };
  const at = (ms: number): number => (flight ? sampleAt(flight, passed(flight) + ms) : rest);
  /**
   * Keyframes play on while the page works on a press: caught at the place of this moment, a thing steps back, up to 25 px in Safari after
   * a flick (measured). So the value is the one of the next picture. Keyframes that have not begun show their first picture then.
   */
  const seen = (): number => at(typeof flight?.animations[0]?.startTime === "number" ? FRAME : 0);
  const write = (value: number): void => {
    if (pose) for (const [element, styles] of pose(value, 0)) Object.assign(element.style, styles);
    draw?.(value);
    follow?.(value);
  };
  const stop = (): void => {
    if (!flight) return;
    rest = seen();
    const { animations } = flight;
    flight = undefined;
    cancelAnimationFrame(frame);
    // Where it is now has to be written before the keyframes go, or one frame shows the target.
    if (pose && animations.length) for (const [element, styles] of pose(rest, 0)) Object.assign(element.style, styles);
    for (const animation of animations) animation.cancel();
  };

  const self: SpringValue = {
    get: seen,
    at,
    velocity: () => (flight ? (at(FRAME) - at(0)) * 60 : 0),
    get isMoving() {
      return flight !== undefined;
    },
    stop,
    set(value) {
      stop();
      rest = value;
      write(value);
    },
    to(target, { velocity = self.velocity(), stiffness, damping, samples: given, onRest } = {}) {
      stop();
      const first = pose?.(rest, 0);
      if (reducesMotion() || (first && typeof first[0]?.[0].animate !== "function")) {
        self.set(target);
        onRest?.();
        return;
      }
      const samples = given ?? springSamples(rest, target, { velocity, stiffness, damping, precision });
      const run: Flight = { start: performance.now(), samples, target, animations: [] };
      flight = run;
      const duration = samplesDuration(samples);
      const arrive = (): void => {
        if (flight !== run) return;
        flight = undefined;
        rest = target;
        draw?.(target);
        follow?.(target);
        onRest?.();
      };
      if (first) {
        const frames = samples.map((value, i) => pose!(value, i / RATE));
        for (const [element, styles] of pose!(target, 0)) Object.assign(element.style, styles);
        const easing = isTogether && CSS.supports("transition-timing-function", TOGETHER) ? TOGETHER : "linear";
        run.animations = first.map(([element], i) => element.animate(frames.map((parts) => parts[i]![1]) as Keyframe[], { duration, easing }));
        run.animations[0]!.onfinish = arrive;
        if (!follow) return;
      }
      const next = (): void => {
        if (flight !== run) return;
        const ms = passed(run);
        if (ms >= duration) return first ? undefined : arrive();
        const value = sampleAt(run, ms);
        if (!first) draw?.(value);
        follow?.(value);
        frame = requestAnimationFrame(next);
      };
      frame = requestAnimationFrame(next);
    },
  };
  return self;
}
