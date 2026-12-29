import { mix } from "./candles.ts";
import type { ChartFrame } from "./frame.ts";
import type { CandleParts } from "./parts.ts";
import { EDGE } from "./scale.ts";
import type { CandleSeries } from "./series.ts";
import type { ChartView } from "./view.ts";

/** Where the marks of an app are placed. */
interface MarkPlaces {
  /** The parts, which hold the marks. */
  parts: CandleParts;
  /** The candles, to find the one of a time. */
  series: CandleSeries;
  /** The sizes on screen, for candles that join. */
  view: ChartView;
}

/** Finds the middle of the group that base candle `i` is in. */
const groupMiddle = (i: number, size: number, phase: number): number =>
  Math.floor((i + phase) / size) * size - phase + size / 2;

/** Puts every mark on its price and its candle, and hides those out of sight. */
export function placeMarks({ parts, series, view }: MarkPlaces, frame: ChartFrame): void {
  /** Finds the candle of a moment, also while candles join. */
  const xOfTime = (time: number): number => {
    const i = series.indexAt(time);
    const small = groupMiddle(i, view.fine, frame.phase);
    return frame.x(mix(small, groupMiddle(i, view.coarse, frame.bigPhase), view.joined.at));
  };
  for (const mark of parts.marks()) {
    const { price, time } = mark.dataset;
    const x = time ? xOfTime(Number(time)) : 0;
    const y = price ? frame.y(Number(price)) : 0;
    const isInWidth = !time || (x >= 0 && x <= frame.width);
    const isInHeight = !price || (y > EDGE.top - 10 && y < frame.floor);
    mark.hidden = !(isInWidth && isInHeight);
    if (time) mark.style.left = "0";
    if (price) mark.style.top = "0";
    mark.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
  }
}
