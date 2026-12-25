// Two numbers that move together, for a range with two ends. Each end has its own spring and its own speed, but both are played as one
// browser animation, because elements between the ends depend on both.
import { clamp } from "./utils.ts";
import { springSamples, springValue, type Pose, type SpringOptions } from "./spring.ts";

export type Pair = readonly [number, number];

export interface PairOptions {
  pose: (from: number, to: number) => ReturnType<Pose>;
  /** With every value, on every frame while it flies. */
  follow?: () => void;
  /** The pose has a `clip-path` beside its transforms: see `springValue`. */
  isTogether?: boolean;
  /** Differences below this do not matter. */
  precision: () => number;
}

export interface PairValue {
  get(): Pair;
  /** Of both ends, in units per second. */
  velocity(): Pair;
  set(from: number, to: number): void;
  /** `velocity`: of both ends, in units per second. Without it they keep the speed they have. */
  to(target: Pair, options?: Omit<SpringOptions, "velocity" | "samples"> & { velocity?: Pair }): void;
  stop(): void;
  readonly isMoving: boolean;
}

export function pairValue(initial: Pair, { pose, follow, precision, isTogether }: PairOptions): PairValue {
  /** Where each end is at every 60th of a second. */
  let ways: readonly [readonly number[], readonly number[]] = [[initial[0]], [initial[1]]];
  const at = (way: readonly number[], time: number): number => {
    const position = clamp(time, 0, way.length - 1);
    const index = Math.floor(position);
    const next = way[index + 1];
    return next === undefined ? way[index]! : way[index]! + (next - way[index]!) * (position - index);
  };
  const pairAt = (time: number): Pair => [at(ways[0], time), at(ways[1], time)];
  // The value of this spring is the time, counted in samples.
  const clock = springValue(0, { isTogether, pose: (time) => pose(...pairAt(time)), follow: () => follow?.() });
  const speedNow = (): Pair => {
    if (!clock.isMoving) return [0, 0];
    const time = clock.get();
    const [now, next] = [pairAt(time), pairAt(time + 1)];
    return [(next[0] - now[0]) * 60, (next[1] - now[1]) * 60];
  };
  const self: PairValue = {
    get: () => pairAt(clock.get()),
    velocity: speedNow,
    get isMoving() {
      return clock.isMoving;
    },
    stop() {
      if (clock.isMoving) self.set(...self.get());
    },
    set(from, to) {
      clock.stop();
      ways = [[from], [to]];
      clock.set(0);
    },
    to(target, { velocity, stiffness, damping, onRest } = {}) {
      const now = self.get();
      const speed = velocity ?? speedNow();
      const way = (i: 0 | 1): number[] =>
        now[i] === target[i] && !speed[i] ? [target[i]] : springSamples(now[i], target[i], { velocity: speed[i], stiffness, damping, precision: precision() });
      clock.stop();
      ways = [way(0), way(1)];
      clock.set(0);
      const last = Math.max(ways[0].length, ways[1].length) - 1;
      const samples = Array.from({ length: last + 1 }, (_, i) => i);
      clock.to(last, { samples, onRest });
    },
  };
  return self;
}
