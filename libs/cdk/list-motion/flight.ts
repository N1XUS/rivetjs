// The numbers of a flight: place, how far it is closed, how pale it is. Critically damped and in closed form, so place and speed are
// known at any moment without asking the page, and what adds up at the start (rows that touch) adds up on the whole way.

/** `y` in pixels, `c` the pixels of its height that are closed, `f` how pale: 0 is there, 1 is gone. */
export type Point = readonly [y: number, c: number, f: number];

export interface State {
  at: Point;
  /** Per second. */
  speed: Point;
}

export interface Flight extends State {
  to: Point;
  /** Natural frequency: 21 looks finished after 280 ms. */
  pull: number;
  /** Milliseconds before it starts. */
  delay: number;
}

export const STILL: Point = [0, 0, 0];
/** What nobody sees. */
const CLOSE: Point = [0.2, 0.2, 0.01];
const SLOW: Point = [8, 8, 0.4];
/** Two seconds. */
const LONGEST = 120;

const each = (fn: (i: 0 | 1 | 2) => number): Point => [fn(0), fn(1), fn(2)];

/** Where a flight is `ms` after its change. */
export function stateAt(flight: Flight, ms: number): State {
  const t = Math.max(0, ms - flight.delay) / 1000;
  if (!t) return { at: flight.at, speed: flight.speed };
  const { at, to, speed, pull } = flight;
  const fade = Math.exp(-pull * t);
  const away = each((i) => at[i] - to[i]);
  const push = each((i) => speed[i] + pull * away[i]);
  return {
    at: each((i) => to[i] + (away[i] + push[i] * t) * fade),
    speed: each((i) => (push[i] - pull * (away[i] + push[i] * t)) * fade),
  };
}

/** Nothing to see: it is where it belongs and stands still. */
export const isAtRest = ({ at, to, speed }: Flight): boolean =>
  at.every((value, i) => Math.abs(value - to[i]!) < CLOSE[i]! * 2 && Math.abs(speed[i]!) < SLOW[i]!);

/** Points at 60 per second until nobody sees a difference; the last one is exactly the target. */
export function pointsOf(flight: Flight): Point[] {
  const points: Point[] = [];
  for (let n = 0; n < LONGEST; n++) {
    const { at } = stateAt(flight, flight.delay + (n * 1000) / 60);
    points.push(at);
    if (n > 3 && at.every((value, i) => Math.abs(value - flight.to[i]!) < CLOSE[i]!)) break;
  }
  points.push(flight.to);
  return points;
}

/** Browser animations of one change: they share the time of the first one. */
export interface Player {
  readonly animations: Animation[];
  readonly clock: Animation | undefined;
  /** The one that ends last. */
  readonly longest: Animation | undefined;
  start(elements: readonly Element[], flight: Flight, pose: (point: Point) => Keyframe, pseudoElement?: string): void;
}

export function playerOf(): Player {
  const animations: Animation[] = [];
  let longest: Animation | undefined;
  let end = 0;
  return {
    animations,
    get clock() {
      return animations[0];
    },
    get longest() {
      return longest;
    },
    start(elements, flight, pose, pseudoElement) {
      if (!elements.length) return;
      const frames = pointsOf(flight).map(pose);
      const { delay } = flight;
      const duration = delay + ((frames.length - 1) * 1000) / 60;
      // Waiting is part of the way: Safari does not begin an animation that has a `delay` while the page's script is busy.
      if (delay) {
        frames.forEach((frame, i) => (frame.offset = Math.min(1, (delay + (i * 1000) / 60) / duration)));
        frames.unshift({ ...frames[0], offset: 0 });
      }
      for (const element of elements) {
        const animation = element.animate(frames, { duration, fill: "both", ...(pseudoElement && { pseudoElement }) });
        animations.push(animation);
        if (duration > end) ((end = duration), (longest = animation));
      }
    },
  };
}
