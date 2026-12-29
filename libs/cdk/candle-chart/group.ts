import type { Candle } from "./types.ts";

/** How many base candles the first group lacks so that groups begin at round times: 15 minutes at :00, :15, :30, :45. */
export function phaseOf(first: number, step: number, size: number): number {
  return step > 0 ? ((Math.round(first / step) % size) + size) % size : 0;
}

/** Joins the candles from `from` up to `to`, which is not included, into one. */
function joinCandles(base: readonly Candle[], from: number, to: number): Candle {
  const { time, open, high, low } = base[from]!;
  const group: Candle = { time, open, high, low, close: base[to - 1]!.close };
  for (let i = from; i < to; i++) {
    const candle = base[i]!;
    if (candle.high > group.high) group.high = candle.high;
    if (candle.low < group.low) group.low = candle.low;
    if (candle.volume !== undefined) group.volume = (group.volume ?? 0) + candle.volume;
  }
  return group;
}

/** Joins every `size` neighbours into one. `into` is continued from its last group: only that one can still change. */
export function groupCandles(
  base: readonly Candle[],
  size: number,
  phase: number,
  into: Candle[] = [],
): Candle[] {
  if (size === 1) return base as Candle[];
  const count = Math.ceil((base.length + phase) / size);
  for (let j = Math.max(0, into.length - 1); j < count; j++) {
    into[j] = joinCandles(base, Math.max(0, j * size - phase), Math.min(base.length, (j + 1) * size - phase));
  }
  into.length = count;
  return into;
}
