import { reducesMotion } from "../gestures/index.tsx";
import { EDGE, priceRange, STILL } from "./scale.ts";
import type { CandleSeries } from "./series.ts";
import type { Candle } from "./types.ts";
import type { ChartView } from "./view.ts";

/** A place in the plot, and the candle that is read there. */
export interface CandleReading {
  /** The candle as it is grouped now. */
  candle: Candle;
  /** Pixels from the left to its middle. */
  x: number;
  /** Pixels from the top to the row that is read. */
  y: number;
}

/** Everything one frame is drawn from. */
export interface ChartFrame {
  /** Pixels from the left edge to the prices. */
  width: number;
  /** Pixels from the top to the times. */
  floor: number;
  /** Pixels that one base candle takes. */
  perCandle: number;
  /** The smaller candles, which are drawn. */
  small: Candle[];
  /** The larger candles, into which the smaller ones go. */
  big: Candle[];
  /** How many base candles the first small one lacks. */
  phase: number;
  /** How many base candles the first large one lacks. */
  bigPhase: number;
  /** Index of the first small candle on screen. */
  from: number;
  /** Index of the last small candle on screen. */
  to: number;
  /** The price at the lower end of the candles. */
  low: number;
  /** The price at the upper end of the candles. */
  high: number;
  /** Whether prices are still on their way to their new places. */
  isScaling: boolean;
  /** Height of the newest price in the plot. */
  lastY: number;
  /** Whether the newest base candle rose or stayed. */
  isLastUp: boolean;
  /** What is read in this frame, if anything is. */
  read: CandleReading | undefined;
  /** Turns a place among the base candles into pixels from the left. */
  x(at: number): number;
  /** Turns a price into pixels from the top. */
  y(price: number): number;
  /** Turns pixels from the top into a price. */
  priceAt(y: number): number;
}

/** The prices at the bottom and the top of the plot. They glide when the candles on screen are others. */
export interface PriceScale {
  /** The price at the lower end of the candles. */
  low: number;
  /** The price at the upper end of the candles. */
  high: number;
  /** The newest price as it is shown, on its way to the real one. */
  last: number;
  /** One frame towards these prices. Returns whether it goes on. */
  follow(range: [low: number, high: number], close: number, seconds: number): boolean;
}

/** Starts with the prices of the first picture, so that the canvas takes over without a jump. */
export function createPriceScale(series: CandleSeries, size: number): PriceScale {
  const candles = series.group(size);
  const [low, high] = priceRange(candles, candles.length - STILL, candles.length);
  const prices: PriceScale = {
    low,
    high,
    last: series.base.at(-1)?.close ?? 0,
    follow([nextLow, nextHigh], close, seconds) {
      const isStill = reducesMotion();
      /** How much of the way is gone in this frame. */
      const share = (perSecond: number): number => (isStill ? 1 : 1 - Math.exp(-seconds * perSecond));
      prices.low += (nextLow - prices.low) * share(11);
      prices.high += (nextHigh - prices.high) * share(11);
      prices.last += (close - prices.last) * share(14);
      const range = prices.high - prices.low;
      const rest = Math.abs(nextLow - prices.low) + Math.abs(nextHigh - prices.high);
      const isLastMoving = Math.abs(close - prices.last) > range * 0.0005;
      if (!isLastMoving) prices.last = close;
      return isLastMoving || rest > range * 0.002;
    },
  };
  return prices;
}

/** Works out one frame, and moves the prices on by it. */
export function measureFrame(
  series: CandleSeries,
  view: ChartView,
  prices: PriceScale,
  seconds: number,
): ChartFrame {
  const { fine, coarse } = view;
  const right = view.right.at;
  const [width, perCandle] = [view.plotWidth(), view.pixels()];
  const small = series.group(fine);
  const phase = series.phase(fine);
  const from = Math.max(0, Math.floor((right - width / perCandle + phase) / fine) - 1);
  const to = Math.min(small.length - 1, Math.ceil((right + phase) / fine));
  const now = series.base.at(-1)!;
  const isScaling = prices.follow(priceRange(small, from, to), now.close, seconds);
  const { low, high, last } = prices;
  const floor = view.height - EDGE.bottom;
  const room = floor - EDGE.volume - EDGE.top;
  const frame: ChartFrame = {
    width,
    floor,
    perCandle,
    small,
    big: series.group(coarse),
    phase,
    bigPhase: series.phase(coarse),
    from,
    to,
    low,
    high,
    isScaling,
    lastY: 0,
    isLastUp: now.close >= now.open,
    read: undefined,
    x: (at) => width - (right - at) * perCandle,
    y: (price) => EDGE.top + ((high - price) / (high - low)) * room,
    priceAt: (y) => high - ((y - EDGE.top) / room) * (high - low),
  };
  frame.lastY = frame.y(last);
  return frame;
}
