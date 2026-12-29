// Lines on the plan: how long, a part of one, the same way beside it, the coil of a warm floor.
import type { Box, Point } from "@rivetjs/cdk/home-plan";

export const clamp = (value: number, from: number, to: number): number => Math.min(to, Math.max(from, value));
export const smooth = (share: number): number => {
  const at = clamp(share, 0, 1);
  return at * at * (3 - 2 * at);
};

export const longOf = (line: readonly Point[]): number =>
  line.reduce((sum, [x, y], i) => (i ? sum + Math.hypot(x - line[i - 1]![0], y - line[i - 1]![1]) : 0), 0);

/** The part of a line between two shares of its length. */
export function cut(line: readonly Point[], from: number, to: number): Point[] {
  const all = longOf(line);
  const [start, end] = [clamp(from, 0, 1) * all, clamp(to, 0, 1) * all];
  const part: Point[] = [];
  if (end - start < 0.01) return part;
  let at = 0;
  for (let i = 1; i < line.length; i++) {
    const [[ax, ay], [bx, by]] = [line[i - 1]!, line[i]!];
    const long = Math.hypot(bx - ax, by - ay);
    if (!long) continue;
    const on = (way: number): Point => [ax + ((bx - ax) * way) / long, ay + ((by - ay) * way) / long];
    if (at + long > start && at < end) {
      if (!part.length) part.push(on(Math.max(0, start - at)));
      part.push(on(Math.min(long, end - at)));
    }
    at += long;
  }
  return part;
}

/** The same way, `by` to the right of it. */
export function beside(line: readonly Point[], by: number): Point[] {
  const side = (a: Point | undefined, b: Point | undefined): Point => {
    if (!a || !b) return [0, 0];
    const long = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    return [-(b[1] - a[1]) / long, (b[0] - a[0]) / long];
  };
  return line.map((at, i) => {
    const before = side(line[i - 1], at);
    const after = side(at, line[i + 1]);
    const isStraight = i === 0 || i === line.length - 1 || (Math.abs(before[0] - after[0]) < 0.01 && Math.abs(before[1] - after[1]) < 0.01);
    const way = isStraight ? (i === 0 ? after : before) : [before[0] + after[0], before[1] + after[1]];
    return [at[0] + way[0]! * by, at[1] + way[1]! * by];
  });
}

/** To the middle and back between its own turns, so that warm lies beside cool. Both ends are at the lower right. */
export function coil([left, top, right, bottom]: Box, pitch: number): Point[] {
  const turn = (x0: number, y0: number, x1: number, y1: number): Point[] => {
    const line: Point[] = [[x1, y1]];
    const step = 2 * pitch;
    for (;;) {
      line.push([x1, y0], [x0, y0]);
      if (y1 - y0 < step) return line;
      line.push([x0, y1]);
      if (x1 - x0 < step * 1.5) return line;
      x1 -= step;
      line.push([x1, y1]);
      y0 += step;
      x0 += step;
      y1 -= step;
      if (y1 - y0 < pitch * 0.9 || x1 - x0 < pitch * 0.9) return line;
    }
  };
  const there = turn(left, top, right, bottom);
  const back = turn(left + pitch, top + pitch, right - pitch, bottom - pitch);
  back[0] = [back[0]![0], bottom];
  const [end, start] = [there.at(-1)!, back.at(-1)!];
  const corner: Point[] = end[0] !== start[0] && end[1] !== start[1] ? [[start[0], end[1]]] : [];
  return [...there, ...corner, ...back.reverse()];
}
