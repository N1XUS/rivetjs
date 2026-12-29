import { groupCandles, phaseOf } from "./group.ts";
import type { Candle, CandleChartOptions } from "./types.ts";

/** The candles of the app, and the same ones joined into longer times. */
export interface CandleSeries {
  /** Every candle as the app gives it, oldest first. */
  base: Candle[];
  /** Milliseconds that one base candle lasts. */
  step: number;
  /** Reads new data. Returns how many candles are new, below zero when there are fewer now. */
  read(): number;
  /** The candles joined by this size. Made once, then continued. */
  group(size: number): Candle[];
  /** How many base candles the first group of this size lacks. */
  phase(size: number): number;
  /** Finds the last candle that began before `time`, by halves. */
  indexAt(time: number): number;
}

/** Keeps the candles of the app. A new price changes the last group only. */
export function createSeries(options: CandleChartOptions): CandleSeries {
  let given: readonly Candle[] | undefined;
  let groups = new Map<number, Candle[]>();

  /** Starts again with another array of the app. */
  const start = (data: readonly Candle[]): void => {
    given = data;
    series.base = [...data];
    series.step = options.step ?? Math.max(1, (data[1]?.time ?? 1) - (data[0]?.time ?? 0));
    groups = new Map();
  };
  /** Puts the candle of this moment at the end, or in place of the one that stands there. */
  const setLast = (last: Candle): void => {
    const { base } = series;
    const end = base.at(-1);
    if (!end || last.time > end.time) base.push(last);
    else if (last.time === end.time) base[base.length - 1] = last;
    for (const [size, known] of groups) if (size > 1) groupCandles(base, size, series.phase(size), known);
  };
  const series: CandleSeries = {
    base: [],
    step: 1,
    read() {
      const before = series.base.length;
      const { data, last } = options;
      if (data !== given) start(data);
      if (last) setLast(last);
      return series.base.length - before;
    },
    group(size) {
      let known = groups.get(size);
      if (!known) groups.set(size, (known = groupCandles(series.base, size, series.phase(size))));
      return known;
    },
    phase: (size) => phaseOf(series.base[0]?.time ?? 0, series.step, size),
    indexAt(time) {
      let low = 0;
      let high = series.base.length - 1;
      while (low < high) {
        const middle = (low + high + 1) >> 1;
        if (series.base[middle]!.time <= time) low = middle;
        else high = middle - 1;
      }
      return low;
    },
  };
  series.read();
  return series;
}
