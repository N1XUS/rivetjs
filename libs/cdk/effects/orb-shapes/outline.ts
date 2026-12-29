// Turns any drawing into an outline of a fixed number of points and features that belong to places on it. Two outlines always
// have the same points in the same order, so every shape can become every other one.
export type Point = readonly [x: number, y: number];

export interface OrbStroke {
  points: readonly Point[];
  /** The last point runs back into the first. @default true when they meet, as in a circle drawn by hand */
  isClosed?: boolean;
}

/** An eye, a mouth, a raindrop: whatever is not the body. */
export interface Feature {
  points: Point[];
  isRing: boolean;
  length: number;
  center: Point;
  /** Place on the outline it grows out of. */
  root: number;
  isEye: boolean;
  isMouth: boolean;
}

export interface Figure {
  outline: Point[];
  features: Feature[];
  /** The drawing has no closed line: the body is its longest one, walked there and back. */
  isLine: boolean;
}

/** Points of an outline, of a ring and of an open line. */
export const OUTLINE = 240;
export const RING = 40;
export const LINE = 28;
const MOST_FEATURES = 12;
const TAU = Math.PI * 2;

export const distance = (a: Point, b: Point): number => Math.hypot(a[0] - b[0], a[1] - b[1]);
export const mean = (points: readonly Point[]): Point => {
  let x = 0;
  let y = 0;
  for (const point of points) {
    x += point[0];
    y += point[1];
  }
  return [x / points.length, y / points.length];
};
const lengthOf = (points: readonly Point[]): number => points.reduce((sum, point, i) => (i ? sum + distance(point, points[i - 1]!) : 0), 0);

/** A line of many short steps comes from a hand: its tremor goes, its corners stay within a step. Lines with few points are meant. */
function steady(points: readonly Point[]): readonly Point[] {
  const length = lengthOf(points);
  if (points.length < 24 || points.some((point, i) => i > 0 && distance(point, points[i - 1]!) > length * 0.06)) return points;
  let line = points;
  for (let pass = 0; pass < 3; pass++)
    line = line.map((point, i) => {
      const [before, after] = [line[i - 1], line[i + 1]];
      return before && after ? [(before[0] + 2 * point[0] + after[0]) / 4, (before[1] + 2 * point[1] + after[1]) / 4] : point;
    });
  return line;
}

/** Twice the signed area (positive: clockwise on a screen) and the centre of it. */
function areaOf(points: readonly Point[]): { twice: number; center: Point } {
  let twice = 0;
  let x = 0;
  let y = 0;
  points.forEach((from, i) => {
    const to = points[(i + 1) % points.length]!;
    const cross = from[0] * to[1] - to[0] * from[1];
    twice += cross;
    x += (from[0] + to[0]) * cross;
    y += (from[1] + to[1]) * cross;
  });
  return { twice, center: [x / (3 * twice || 1), y / (3 * twice || 1)] };
}

/**
 * A line whose ends meet, as in a circle drawn by hand: from where they are nearest, so an end that runs over the start is cut
 * off. `undefined` when there is a wide gap: a 3, a C or a U stays open.
 */
function shut(points: readonly Point[], length: number): readonly Point[] | undefined {
  const last = points.length - 1;
  let near = length * 0.1;
  let ends: [number, number] | undefined;
  let start = 0;
  for (let i = 0; i < last; i++) {
    if (i) start += distance(points[i]!, points[i - 1]!);
    if (start > length * 0.15) break;
    let end = 0;
    for (let j = last; j > i; j--) {
      if (j < last) end += distance(points[j]!, points[j + 1]!);
      if (end > length * 0.15) break;
      // What would be cut off counts too, or a clean circle loses a piece for a hair's breadth.
      const gap = distance(points[i]!, points[j]!) + (start + end) * 0.05;
      if (gap >= near) continue;
      near = gap;
      ends = [i, j];
    }
  }
  return ends && points.slice(ends[0], ends[1] + 1);
}

/** `count` points at equal distances along a line. */
export function even(points: readonly Point[], count: number, isClosed: boolean): Point[] {
  const line = isClosed ? [...points, points[0]!] : points;
  const lengths = [0];
  for (let i = 1; i < line.length; i++) lengths.push(lengths[i - 1]! + distance(line[i]!, line[i - 1]!));
  const total = lengths.at(-1)!;
  const out: Point[] = [];
  let j = 1;
  for (let i = 0; i < count; i++) {
    const at = (total * i) / (isClosed ? count : count - 1);
    while (j < lengths.length - 1 && lengths[j]! < at) j++;
    const share = (at - lengths[j - 1]!) / (lengths[j]! - lengths[j - 1]! || 1);
    const [from, to] = [line[j - 1]!, line[j]!];
    out.push([from[0] + (to[0] - from[0]) * share, from[1] + (to[1] - from[1]) * share]);
  }
  return out;
}

/** A closed line that starts at its top and runs clockwise. */
function loop(points: readonly Point[], count: number): Point[] {
  const line = even(areaOf(points).twice < 0 ? [...points].reverse() : points, count, true);
  const center = mean(line);
  let top = 0;
  let best = Infinity;
  line.forEach((point, i) => {
    const off = Math.abs(Math.atan2(point[0] - center[0], center[1] - point[1])) - (center[1] - point[1]) * 0.01;
    if (off < best) {
      best = off;
      top = i;
    }
  });
  return [...line.slice(top), ...line.slice(0, top)];
}

/** Half the width of an open line: enough to tell its two sides and its ends apart. */
const HAIR = 0.006;

/** Pulls the way there and the way back a hair apart, so that both ends are round and every point has an outside. */
function rounded(way: readonly Point[], there: number): Point[] {
  const count = way.length;
  return way.map((point, i) => {
    const isEnd = i === 0 || i === there;
    const [before, after] = [way[(i + count - 1) % count]!, way[(i + 1) % count]!];
    // At an end both neighbours lie behind it: outside is straight on.
    const x = isEnd ? point[0] - (before[0] + after[0]) / 2 : after[1] - before[1];
    const y = isEnd ? point[1] - (before[1] + after[1]) / 2 : before[0] - after[0];
    const length = Math.hypot(x, y) || 1;
    return [point[0] + (x / length) * HAIR, point[1] + (y / length) * HAIR];
  });
}

/**
 * An open line walked there and back. Which stretch of a closed outline becomes the way there is free: the one that is taken where
 * every point has the shortest way from a circle, so that the outline closes like a mouth and does not turn over at the ends.
 */
function thereAndBack(points: readonly Point[]): Point[] {
  let best = Infinity;
  let out: Point[] = [];
  for (const line of [points, [...points].reverse()]) {
    for (let there = OUTLINE * 0.5; there <= OUTLINE * 0.75; there += OUTLINE * 0.05) {
      const back = OUTLINE - there;
      const way = rounded([...even(line, there + 1, false), ...even([...line].reverse(), back + 1, false).slice(1, -1)], there);
      for (let start = 0; start < OUTLINE; start += 6) {
        let far = 0;
        for (let i = 0; i < OUTLINE; i += 6) {
          const angle = (i / OUTLINE) * TAU;
          const point = way[(start + i) % OUTLINE]!;
          far += (point[0] - Math.sin(angle)) ** 2 + (point[1] + Math.cos(angle)) ** 2;
        }
        if (far < best) {
          best = far;
          out = [...way.slice(start), ...way.slice(0, start)];
        }
      }
    }
  }
  return out;
}

/** Where on the outline a feature belongs: towards it from the middle, near it, and not where another one is already. */
export function rootOf(center: Point, outline: readonly Point[], taken: number[]): number {
  const isAside = Math.hypot(...center) > 0.06;
  const towards = Math.atan2(center[0], -center[1]);
  let root = 0;
  let best = Infinity;
  outline.forEach((point, i) => {
    const turn = Math.atan2(point[0], -point[1]) - towards;
    const cost =
      (isAside ? 1.6 * Math.abs(Math.atan2(Math.sin(turn), Math.cos(turn))) : 0) +
      0.5 * distance(point, center) +
      (taken.some((other) => Math.min((i - other + OUTLINE) % OUTLINE, (other - i + OUTLINE) % OUTLINE) < OUTLINE * 0.1) ? 1.2 : 0);
    if (cost < best) {
      best = cost;
      root = i;
    }
  });
  taken.push(root);
  return root;
}

const oval = (x: number, y: number, width: number, height: number): Point[] =>
  Array.from({ length: RING }, (_, i) => [x + Math.sin((i / RING) * TAU) * width, y - Math.cos((i / RING) * TAU) * height]);

/**
 * The largest closed line is the body, the others are features in it or around it. Without a closed line the longest one is the
 * body. Eyes and a mouth are recognised by where they are. `undefined`: nothing to draw.
 */
export function figureOf(strokes: readonly OrbStroke[]): Figure | undefined {
  const lines = strokes
    .filter(({ points }) => points.length > 1 && points.every((point) => Number.isFinite(point[0]) && Number.isFinite(point[1])))
    .map(({ points: drawn, isClosed }) => {
      const points = steady(drawn);
      const length = lengthOf(points);
      const area = Math.abs(areaOf(points).twice) / 2;
      const round = isClosed === undefined && area > length * length * 0.03 ? shut(points, length) : undefined;
      return { points: round ?? points, length, area, isClosed: isClosed ?? !!round };
    })
    .filter(({ length }) => length > 0);
  if (!lines.length) return undefined;
  const loops = lines.filter((line) => line.isClosed && line.area > line.length * line.length * 0.01);
  const isLine = !loops.length;
  const body = isLine ? lines.reduce((a, b) => (b.length > a.length ? b : a)) : loops.reduce((a, b) => (b.area > a.area ? b : a));
  const raw = isLine ? [...body.points, ...[...body.points].reverse().slice(1, -1)] : body.points;

  // Every shape has the area of the circle, as long as nothing sticks out too far.
  const { twice, center } = areaOf(raw);
  const sides = ([0, 1] as const).map((axis) => raw.map((point) => point[axis]));
  const middle: Point = isLine ? [(Math.min(...sides[0]!) + Math.max(...sides[0]!)) / 2, (Math.min(...sides[1]!) + Math.max(...sides[1]!)) / 2] : center;
  const reach = Math.max(...lines.map(({ points }) => Math.max(...points.map((point) => distance(point, middle)))));
  const scale = 1 / Math.max(isLine ? 0 : Math.sqrt(Math.abs(twice) / TAU), reach / 1.3);
  const fit = (points: readonly Point[]): Point[] => points.map((point) => [(point[0] - middle[0]) * scale, (point[1] - middle[1]) * scale]);

  const outline = isLine ? thereAndBack(fit(body.points)) : loop(fit(raw), OUTLINE);
  const taken: number[] = [];
  const features = lines
    .filter((line) => line !== body)
    .sort((a, b) => b.length - a.length)
    .slice(0, MOST_FEATURES)
    .map((line): Feature => {
      const points = fit(line.points);
      const length = line.length * scale;
      const isDot = length < 0.16;
      const isRing = line.isClosed || isDot;
      const shown = isDot ? loop(oval(...mean(points), 0.055, 0.075), RING) : isRing ? loop(points, RING) : even(points, LINE, false);
      const place = mean(shown);
      return { points: shown, isRing, length, center: place, root: rootOf(place, outline, taken), isEye: false, isMouth: false };
    });
  // Two rings at the same height, one on each side, are eyes. The longest open line below the middle is their mouth.
  for (const one of features) {
    one.isEye =
      one.isRing &&
      one.length < 1.2 &&
      one.center[1] < 0.12 &&
      Math.abs(one.center[0]) > 0.12 &&
      features.some((two) => two !== one && two.isRing && Math.abs(two.center[0] + one.center[0]) < 0.1 && Math.abs(two.center[1] - one.center[1]) < 0.08);
  }
  const mouth = features.find((one) => !one.isRing && Math.abs(one.center[0]) < 0.12 && one.center[1] > 0);
  if (mouth && features.some((one) => one.isEye)) mouth.isMouth = true;
  return { outline, features, isLine };
}
