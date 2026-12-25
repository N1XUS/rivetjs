// Candles: grouping, the scale, and the first picture for the server. Pure functions.

export interface Candle {
  /** When it began, in milliseconds since 1970. */
  time: number;
  open: number;
  high: number;
  low: number;
  close: number;
  /** How much was traded. Drawn as low bars at the bottom. */
  volume?: number;
}

/** Around the plot, in pixels: prices on the right, times below, and the room the volume takes. */
export const EDGE = { right: 64, bottom: 30, top: 14, volume: 40, gap: 18 } as const;
/** Width of one candle with the space around it, when nobody has zoomed yet. */
export const SLOT = 9;
/** How much of its slot a candle fills. */
export const BODY = 0.68;

/** How many base candles the first group lacks so that groups begin at round times: 15 minutes at :00, :15, :30, :45. */
export function phaseOf(first: number, step: number, size: number): number {
  return step > 0 ? ((Math.round(first / step) % size) + size) % size : 0;
}

/** Joins every `size` neighbours into one. `into` is continued from its last group: only that one can still change. */
export function groupCandles(base: readonly Candle[], size: number, phase: number, into: Candle[] = []): Candle[] {
  if (size === 1) return base as Candle[];
  const count = Math.ceil((base.length + phase) / size);
  for (let j = Math.max(0, into.length - 1); j < count; j++) {
    const from = Math.max(0, j * size - phase);
    const to = Math.min(base.length, (j + 1) * size - phase);
    const first = base[from]!;
    const group: Candle = { time: first.time, open: first.open, high: first.high, low: first.low, close: base[to - 1]!.close };
    for (let i = from; i < to; i++) {
      const candle = base[i]!;
      if (candle.high > group.high) group.high = candle.high;
      if (candle.low < group.low) group.low = candle.low;
      if (candle.volume !== undefined) group.volume = (group.volume ?? 0) + candle.volume;
    }
    into[j] = group;
  }
  into.length = count;
  return into;
}

/** 1, 2, 5 or 10 times a power of ten: about five lines between the lowest and the highest price. */
export function priceStep(range: number): number {
  const raw = range / 5 || 1;
  const power = 10 ** Math.floor(Math.log10(raw));
  const unit = raw / power;
  return (unit < 1.5 ? 1 : unit < 3.5 ? 2 : unit < 7.5 ? 5 : 10) * power;
}

const MINUTE = 6e4;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;
const TIMES = [MINUTE, 5 * MINUTE, 10 * MINUTE, 15 * MINUTE, 30 * MINUTE, HOUR, 2 * HOUR, 4 * HOUR, 8 * HOUR, DAY, 2 * DAY, 7 * DAY, 14 * DAY, 28 * DAY];

/** The distance of the times below: a round one that leaves each of them its place. `perCandle`: pixels of one base candle. */
export const timeStep = (step: number, perCandle: number): number => TIMES.find((time) => time >= step && (time / step) * perCandle > 84) ?? 84 * DAY;

/** Lowest and highest price of a range with some room above and below. */
export function priceRange(candles: readonly Candle[], from: number, to: number): [low: number, high: number] {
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

/** The first picture holds this many candles. It hangs on the right edge, so a narrow screen sees fewer of them. */
export const STILL = 110;

export interface StillCandles {
  /** Paths; x is negative, counted from the right edge of the plot. */
  up: string;
  down: string;
  volumeUp: string;
  volumeDown: string;
  line: string;
  prices: readonly { y: number; price: number }[];
  times: readonly { x: number; time: number }[];
  last: { y: number; price: number; isUp: boolean };
  range: [low: number, high: number];
}

/** What the server draws: the last candles as they stand before anybody touches the chart. */
export function stillCandles(candles: readonly Candle[], { size = 1, step, height }: { size?: number; step: number; height: number }): StillCandles {
  const all = groupCandles(candles, size, phaseOf(candles[0]?.time ?? 0, step, size));
  const from = Math.max(0, all.length - STILL);
  const [low, high] = priceRange(all, from, all.length);
  const bottom = height - EDGE.bottom - EDGE.volume;
  const y = (price: number): number => EDGE.top + ((high - price) / (high - low)) * (bottom - EDGE.top);
  const width = SLOT * BODY;
  const round = (n: number): string => String(Math.round(n * 10) / 10);
  const paths = { up: "", down: "", volumeUp: "", volumeDown: "", line: "" };
  const most = all.slice(from).reduce((max, candle) => Math.max(max, candle.volume ?? 0), 0);
  const times: { x: number; time: number }[] = [];
  const every = timeStep(step * size, SLOT);
  all.slice(from).forEach((candle, i) => {
    const x = -EDGE.gap - (all.length - from - i) * SLOT + SLOT / 2;
    const isUp = candle.close >= candle.open;
    const top = y(Math.max(candle.open, candle.close));
    const end = Math.max(top + 1.5, y(Math.min(candle.open, candle.close)));
    const body = `M${round(x - width / 2)} ${round(top)}h${round(width)}V${round(end)}h${round(-width)}z`;
    paths[isUp ? "up" : "down"] += `M${round(x)} ${round(y(candle.high))}V${round(top)}M${round(x)} ${round(end)}V${round(y(candle.low))}${body}`;
    if (most && candle.volume) {
      const tall = (candle.volume / most) * 30;
      paths[isUp ? "volumeUp" : "volumeDown"] += `M${round(x - width / 2)} ${round(height - EDGE.bottom)}h${round(width)}v${round(-tall)}h${round(-width)}z`;
    }
    paths.line += `${i ? "L" : "M"}${round(x)} ${round(y(candle.close))}`;
    const before = all[from + i - 1];
    if (before && Math.floor(candle.time / every) !== Math.floor(before.time / every)) times.push({ x: x - SLOT / 2, time: candle.time });
  });
  const lines = priceStep(high - low);
  const prices: { y: number; price: number }[] = [];
  for (let n = Math.ceil(low / lines); n * lines < high; n++) prices.push({ y: y(n * lines), price: n * lines });
  const end = all.at(-1);
  return {
    ...paths,
    prices,
    times,
    last: { y: y(end?.close ?? 0), price: end?.close ?? 0, isUp: !end || end.close >= end.open },
    range: [low, high],
  };
}
