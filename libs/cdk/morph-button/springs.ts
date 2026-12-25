// Several numbers on springs that are computed together, ahead of time, so that one change can be handed to the browser as keyframes.
// A number can get its next target later than the others (`at`); until then it goes on to the one it had.
export interface Leg {
  to: number;
  /** Milliseconds from now. @default 0 */
  at?: number;
  /** @default 380 */
  stiffness?: number;
  /** @default 32 */
  damping?: number;
  /** Speed it gets when the leg begins, in units per second. */
  kick?: number;
}

/** Frames per second of the keyframes. */
export const RATE = 60;
const STEPS = 4;
/** Four seconds. */
const LONGEST = 240;

interface Way {
  legs: Leg[];
  values: number[];
  speeds: number[];
}

export interface Springs<K extends string> {
  /** All numbers, `frame` frames after the start. */
  read(frame: number): Record<K, number>;
  /** Puts numbers somewhere, with a speed or at rest. */
  set(values: Partial<Record<K, number>>, speeds?: Partial<Record<K, number>>): void;
  /** From where everything is at `frame` of the last plan. Returns the number of frames. */
  plan(frame: number, next: Partial<Record<K, Leg>>, atLeast: number): number;
}

/** `fine`: numbers that go from 0 to 1. The others are pixels. */
export function springs<K extends string>(initial: Record<K, number>, fine: readonly K[]): Springs<K> {
  const names = Object.keys(initial) as K[];
  const resting = (value: number, speed = 0): Way => ({ legs: [{ to: value }], values: [value], speeds: [speed] });
  const ways = {} as Record<K, Way>;
  for (const name of names) ways[name] = resting(initial[name]);
  const pick = (list: number[], frame: number): number => {
    const index = Math.max(0, Math.min(list.length - 1, frame));
    const low = Math.floor(index);
    const from = list[low]!;
    return from + ((list[low + 1] ?? from) - from) * (index - low);
  };

  return {
    read(frame) {
      const result = {} as Record<K, number>;
      for (const name of names) result[name] = pick(ways[name].values, frame);
      return result;
    },
    set(values, speeds = {}) {
      for (const name of names) if (values[name] !== undefined) ways[name] = resting(values[name]!, speeds[name]);
    },
    plan(frame, next, atLeast) {
      const now = (frame / RATE) * 1000;
      const state = names.map((name) => {
        const way = ways[name];
        const leg = next[name];
        // The target it has right now goes on until the new one begins.
        const had = way.legs.filter((each) => (each.at ?? 0) <= now).at(-1) ?? { to: way.values[0]! };
        const legs: Leg[] = [{ ...had, at: 0, kick: undefined }];
        if (leg) legs.push(leg);
        return {
          name,
          legs,
          turn: 0,
          value: pick(way.values, frame),
          speed: pick(way.speeds, frame),
          size: fine.includes(name) ? 0.01 : 1,
          values: [] as number[],
          speeds: [] as number[],
        };
      });
      for (let i = 0; i < LONGEST; i++) {
        const ms = (i / RATE) * 1000;
        let isOver = i >= atLeast;
        for (const each of state) {
          each.values.push(each.value);
          each.speeds.push(each.speed);
          for (let step = 0; step < STEPS; step++) {
            const coming = each.legs[each.turn + 1];
            if (coming && (coming.at ?? 0) <= ms + (step * 1000) / RATE / STEPS) {
              each.turn++;
              each.speed = coming.kick ?? each.speed;
            }
            const { to, stiffness = 380, damping = 32 } = each.legs[each.turn]!;
            each.speed += (-stiffness * (each.value - to) - damping * each.speed) / (RATE * STEPS);
            each.value += each.speed / (RATE * STEPS);
          }
          const { to } = each.legs[each.turn]!;
          if (each.turn < each.legs.length - 1 || Math.abs(each.value - to) > 0.15 * each.size || Math.abs(each.speed) > 4 * each.size) isOver = false;
        }
        if (isOver) break;
      }
      for (const { name, legs, values, speeds } of state) {
        values.push(legs.at(-1)!.to);
        speeds.push(0);
        ways[name] = { legs, values, speeds };
      }
      return state[0]!.values.length - 1;
    },
  };
}
