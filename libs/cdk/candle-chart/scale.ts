import type { Candle } from "./types.ts";

/** Around the plot, in pixels: prices on the right, times below, and the room the volume takes. */
export const EDGE = { right: 64, bottom: 30, top: 14, volume: 40, gap: 18 } as const;
/** Width of one candle with the space around it, when nobody has zoomed yet. */
export const SLOT = 9;
/** How much of its slot a candle fills. */
export const BODY = 0.68;
/** The first picture holds this many candles. It hangs on the right edge, so a narrow screen sees fewer of them. */
export const STILL = 110;

const MINUTE = 6e4;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;
/** Distances between two times on the axis, all of them round. */
const TIMES = [
  ...[1, 5, 10, 15, 30].map((minutes) => minutes * MINUTE),
  ...[1, 2, 4, 8].map((hours) => hours * HOUR),
  ...[1, 2, 7, 14, 28].map((days) => days * DAY),
];

/** 1, 2, 5 or 10 times a power of ten: about five lines between the lowest and the highest price. */
export function priceStep(range: number): number {
  const raw = range / 5 || 1;
  const power = 10 ** Math.floor(Math.log10(raw));
  const unit = raw / power;
  if (unit < 1.5) return power;
  if (unit < 3.5) return 2 * power;
  return (unit < 7.5 ? 5 : 10) * power;
}

/** The distance of the times below: a round one that leaves each of them its place. `perCandle`: pixels of one base candle. */
export const timeStep = (step: number, perCandle: number): number =>
  TIMES.find((time) => time >= step && (time / step) * perCandle > 84) ?? 84 * DAY;

/** Lowest and highest price of a range with some room above and below. */
export function priceRange(
  candles: readonly Candle[],
  from: number,
  to: number,
): [low: number, high: number] {
  let low = Infinity;
  let high = -Infinity;
  for (let i = Math.max(0, from); i <= Math.min(candles.length - 1, to); i++) {
    low = Math.min(low, candles[i]!.low);
    high = Math.max(high, candles[i]!.high);
  }
  if (low > high) return [0, 1];
  const room = (high - low) * 0.08 || Math.abs(high) * 0.01 || 1;
  return [low - room, high + room];
}
