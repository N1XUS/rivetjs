/** A point on the way. `isWorking`: it cleans or mows on the way here. `part`: the room or the zone it is in. */
export type RoverPoint = readonly [x: number, y: number, isWorking?: boolean, part?: string];

/** Distances of all points of a way from its start. */
export const distancesOf = (way: readonly RoverPoint[]): number[] => {
  let sum = 0;
  return way.map(([x, y], i) => (sum += i ? Math.hypot(x - way[i - 1]![0], y - way[i - 1]![1]) : 0));
};

/** Whether `next` goes on where `before` ended: the points of `before`, but for its last one, are its beginning. */
export const goesOn = (before: readonly RoverPoint[], next: readonly RoverPoint[]): boolean =>
  before.length <= next.length + 1 &&
  before.slice(0, -1).every(([x, y], i) => next[i]?.[0] === x && next[i]?.[1] === y);
