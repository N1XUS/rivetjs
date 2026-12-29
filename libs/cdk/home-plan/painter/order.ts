import type { Camera } from "./camera.ts";
import type { Thing } from "./things.ts";

/** Grounds may touch by this much without one thing being behind the other. */
const SLACK = 0.4;

/**
 * Sorts things from back to front. Who hides whom depends only on which way you look, not on the angle: each of the four ways is worked
 * out once.
 */
export function createOrder(things: readonly Thing[]): (camera: Camera) => readonly Thing[] {
  const known: (readonly Thing[] | undefined)[] = [];
  return ({ cos, sin }) => {
    const [isRight, isDown] = [sin >= 0, cos >= 0];
    return (known[Number(isRight) + 2 * Number(isDown)] ??= sortFrom(things, isRight, isDown));
  };
}

/** Sorts things for one of the four ways to look at the home. */
function sortFrom(things: readonly Thing[], isRight: boolean, isDown: boolean): readonly Thing[] {
  /** Tells whether the first thing is behind the second one. */
  const isBehind = ({ ground: a }: Thing, { ground: b }: Thing): boolean =>
    (isRight ? a[2] > b[0] + SLACK : a[0] < b[2] - SLACK) &&
    (isDown ? a[3] > b[1] + SLACK : a[1] < b[3] - SLACK);

  const sorted: Thing[] = [];
  const done = new Set<number>();
  /** Adds a thing after everything that has to be drawn before it. */
  const add = (i: number): void => {
    if (done.has(i)) return;
    done.add(i);
    const thing = things[i]!;
    for (let n = 0; n < things.length; n++) {
      if (n === i || done.has(n)) continue;
      const other = things[n]!;
      if (isBehind(thing, other) && (!isBehind(other, thing) || (n < i && !thing.wall))) add(n);
    }
    sorted.push(thing);
  };
  things.forEach((_, i) => add(i));
  return sorted;
}
