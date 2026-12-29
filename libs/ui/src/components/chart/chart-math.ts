/** A place in a drawing of 100 by 100, counted from the top left. */
export interface Point {
  /** Distance from the left edge. */
  x: number;
  /** Distance from the top edge. */
  y: number;
}

/** Sizes a step of an axis may have, times a power of ten. */
const NICE_STEPS = [1, 2, 2.5, 5];
const MAX_TICKS = 1000;

/** Finite number from a datum value; `null` / `undefined` / `""` / non-numeric / infinite → `undefined` (a missing value). */
export function numeric(value: unknown): number | undefined {
  if (value == null || value === "") return undefined;
  const n = Number(value);
  return Number.isFinite(n) ? n : undefined;
}

/** `[min, max]` of `values` with a loop (a spread into `Math.min` overflows the call stack past ~100k values). */
export function extent(values: Iterable<number>, lo = Infinity, hi = -Infinity): [number, number] {
  for (const v of values) {
    if (v < lo) lo = v;
    if (v > hi) hi = v;
  }
  return [lo, hi];
}

/** Rounds `range / count` to 1, 2, 2.5 or 5 × 10^n and returns ticks from `min` (floored) to ≥ `max`. */
export function niceTicks(min: number, max: number, count = 5): number[] {
  if (!Number.isFinite(min) || !Number.isFinite(max)) return [0, 1];
  if (max < min) [min, max] = [max, min];
  if (max === min) max = min + 1;
  const raw = (max - min) / Math.max(1, count);
  const power = 10 ** Math.floor(Math.log10(raw));
  const unit = raw / power;
  const step = (NICE_STEPS.find((nice) => unit <= nice) ?? 10) * power;
  const start = Math.floor(min / step) * step;
  const ticks: number[] = [];
  // Bounded: below float resolution (e.g. 1e17 … 1e17 + 16) `v + step === v` and the walk would never advance.
  for (let v = start; v < max + step * 0.5 && ticks.length < MAX_TICKS; v += step) {
    ticks.push(Math.round(v / step) * step);
    if (v + step === v) break;
  }
  const last = ticks[ticks.length - 1]!;
  if (last < max && last + step > last) ticks.push(last + step);
  return ticks;
}

/** Writes a number for a path, with two decimals at most. */
const fmt = (n: number) => (Math.round(n * 100) / 100).toString();

/** Straight segments through the points. */
export function linearPath(points: Point[]): string {
  return points.map((p, i) => `${i ? "L" : "M"}${fmt(p.x)} ${fmt(p.y)}`).join(" ");
}

/** Monotone cubic (Fritsch–Carlson, 1980) through points with increasing x. It never rises above the data or falls below it. */
export function monotonePath(points: Point[]): string {
  const n = points.length;
  if (n < 3) return linearPath(points);
  const dx: number[] = [];
  const slope: number[] = [];
  for (let i = 0; i < n - 1; i++) {
    dx.push(points[i + 1]!.x - points[i]!.x);
    slope.push((points[i + 1]!.y - points[i]!.y) / (dx[i] || 1));
  }
  const tangent: number[] = [slope[0]!];
  for (let i = 1; i < n - 1; i++) {
    const a = slope[i - 1]!;
    const b = slope[i]!;
    tangent.push(
      a * b <= 0
        ? 0
        : (3 * (dx[i - 1]! + dx[i]!)) / ((2 * dx[i]! + dx[i - 1]!) / a + (dx[i]! + 2 * dx[i - 1]!) / b),
    );
  }
  tangent.push(slope[n - 2]!);
  let d = `M${fmt(points[0]!.x)} ${fmt(points[0]!.y)}`;
  for (let i = 0; i < n - 1; i++) {
    const p = points[i]!;
    const q = points[i + 1]!;
    const h = dx[i]! / 3;
    d += ` C${fmt(p.x + h)} ${fmt(p.y + h * tangent[i]!)} ${fmt(q.x - h)} ${fmt(q.y - h * tangent[i + 1]!)} ${fmt(q.x)} ${fmt(q.y)}`;
  }
  return d;
}

/** Closes a line path down to `baseline` (area fill). */
export function areaPath(line: string, points: Point[], baseline: number): string {
  if (!points.length) return "";
  return `${line} L${fmt(points[points.length - 1]!.x)} ${fmt(baseline)} L${fmt(points[0]!.x)} ${fmt(baseline)} Z`;
}

/** Indices of x labels to show: at most `max`, evenly spaced from the first. */
export function labelIndices(count: number, max = 7): number[] {
  if (count <= max) return Array.from({ length: count }, (_, i) => i);
  // Even rhythm beats forcing the last label in: every `step`-th index from the first.
  const step = Math.ceil(count / max);
  const out: number[] = [];
  for (let i = 0; i < count; i += step) out.push(i);
  return out;
}
