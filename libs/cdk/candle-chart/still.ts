import { groupCandles, phaseOf } from "./group.ts";
import { BODY, EDGE, priceRange, priceStep, SLOT, STILL, timeStep } from "./scale.ts";
import type { Candle } from "./types.ts";

/** A price beside the first picture. */
interface StillPrice {
  /** Pixels from the top of the plot. */
  y: number;
  /** The round price at this height. */
  price: number;
}

/** A time below the first picture. */
interface StillTime {
  /** Pixels from the right edge of the plot, below zero. */
  x: number;
  /** The moment in milliseconds since 1970. */
  time: number;
}

/** The newest price of the first picture. */
interface StillLast extends StillPrice {
  /** Whether the newest candle rose or stayed. */
  isUp: boolean;
}

/** The first picture as paths; x is negative, counted from the right edge of the plot. */
export interface StillCandles {
  /** Bodies and wicks of candles that rose. */
  up: string;
  /** Bodies and wicks of candles that fell. */
  down: string;
  /** Volume bars of candles that rose. */
  volumeUp: string;
  /** Volume bars of candles that fell. */
  volumeDown: string;
  /** The line through all closing prices. */
  line: string;
  /** Round prices for the axis on the right. */
  prices: readonly StillPrice[];
  /** Round times for the axis below. */
  times: readonly StillTime[];
  /** The newest price, for its tag on the axis. */
  last: StillLast;
  /** Lowest and highest price of the plot. */
  range: [low: number, high: number];
}

/** How the first picture is drawn. */
interface StillOptions {
  /** How many neighbours are joined into one. @default 1 */
  size?: number;
  /** Milliseconds that one candle of the data lasts. */
  step: number;
  /** Height of the plot in pixels, with its edges. */
  height: number;
}

const WIDTH = SLOT * BODY;
/** Volume bars are as high as this at most, in pixels. */
const VOLUME = 30;

/** Writes a number for a path, with one digit after the point. */
const round = (n: number): string => String(Math.round(n * 10) / 10);

/** Draws wick, body and wick of one candle, from the top down. */
function candlePath(candle: Candle, x: number, y: (price: number) => number): string {
  const top = y(Math.max(candle.open, candle.close));
  const end = Math.max(top + 1.5, y(Math.min(candle.open, candle.close)));
  const wicks = `M${round(x)} ${round(y(candle.high))}V${round(top)}M${round(x)} ${round(end)}V${round(y(candle.low))}`;
  return `${wicks}M${round(x - WIDTH / 2)} ${round(top)}h${round(WIDTH)}V${round(end)}h${round(-WIDTH)}z`;
}

/** Draws one bar of volume, which stands on `floor`. */
const volumePath = (x: number, floor: number, tall: number): string =>
  `M${round(x - WIDTH / 2)} ${round(floor)}h${round(WIDTH)}v${round(-tall)}h${round(-WIDTH)}z`;

/** Finds the round prices between the lowest and the highest one. */
function pricesOf([low, high]: [low: number, high: number], y: (price: number) => number): StillPrice[] {
  const step = priceStep(high - low);
  const prices: StillPrice[] = [];
  for (let n = Math.ceil(low / step); n * step < high; n++) prices.push({ y: y(n * step), price: n * step });
  return prices;
}

/** What the server draws: the last candles as they stand before anybody touches the chart. */
export function stillCandles(
  candles: readonly Candle[],
  { size = 1, step, height }: StillOptions,
): StillCandles {
  const all = groupCandles(candles, size, phaseOf(candles[0]?.time ?? 0, step, size));
  const shown = all.slice(Math.max(0, all.length - STILL));
  const [low, high] = priceRange(shown, 0, shown.length);
  const floor = height - EDGE.bottom;
  /** Turns a price into pixels from the top. */
  const y = (price: number): number =>
    EDGE.top + ((high - price) / (high - low)) * (floor - EDGE.volume - EDGE.top);
  const paths = { up: "", down: "", volumeUp: "", volumeDown: "", line: "" };
  const most = shown.reduce((max, { volume = 0 }) => Math.max(max, volume), 0);
  const times: StillTime[] = [];
  const every = timeStep(step * size, SLOT);
  shown.forEach((candle, i) => {
    const x = -EDGE.gap - (shown.length - i) * SLOT + SLOT / 2;
    const isUp = candle.close >= candle.open;
    paths[isUp ? "up" : "down"] += candlePath(candle, x, y);
    if (most && candle.volume) {
      paths[isUp ? "volumeUp" : "volumeDown"] += volumePath(x, floor, (candle.volume / most) * VOLUME);
    }
    paths.line += `${i ? "L" : "M"}${round(x)} ${round(y(candle.close))}`;
    const before = all[all.length - shown.length + i - 1];
    const isNewTime = before && Math.floor(candle.time / every) !== Math.floor(before.time / every);
    if (isNewTime) times.push({ x: x - SLOT / 2, time: candle.time });
  });
  const { open, close } = shown.at(-1) ?? { open: 0, close: 0 };
  return {
    ...paths,
    prices: pricesOf([low, high], y),
    times,
    last: { y: y(close), price: close, isUp: close >= open },
    range: [low, high],
  };
}
