import { EDGE, SLOT, stillCandles } from "@rivetjs/cdk/candle-chart";
import type { StillCandles } from "@rivetjs/cdk/candle-chart";

import type { CandleData } from "./candles.ts";
import type { OwnProps } from "./root-props.ts";
import type { CandleWords } from "./words.ts";

/** A price beside the plot. */
interface PriceRow {
  /** Pixels from the top of the plot. */
  y: number;
  /** The price as text, empty where the tag of the newest one stands. */
  text: string;
}

/** A time below the plot. */
interface TimeColumn {
  /** Pixels from the right edge of the plot, below zero. */
  x: number;
  /** The time as text, as short as it is on the axis. */
  text: string;
}

/** Where something of the app stands, as CSS lengths. */
export interface MarkPlace {
  /** From the left edge, for a mark with a time. */
  left?: string;
  /** From the upper edge, for a mark with a price. */
  top?: string;
}

/** The chart before its canvas has drawn, with all its words. */
export interface FirstPicture extends Omit<StillCandles, "prices" | "times"> {
  /** The newest price as it stands above the chart. */
  price: string;
  /** The newest price as it stands in its tag. */
  tag: string;
  /** Index of the newest candle, for the range input. */
  count: number;
  /** All prices beside the plot, with their rows. */
  rows: readonly PriceRow[];
  /** All times below the plot, from left to right. */
  hours: readonly TimeColumn[];
}

/** What the first picture is drawn from. */
interface PictureSource {
  /** The live props of the root. */
  props: OwnProps;
  /** The candles of the app. */
  candles: CandleData;
  /** Writes the prices and times of the axes. */
  words: CandleWords;
}

/** Height of the plot in pixels, when the app gives none. */
export const HEIGHT = 340;

/** Draws what the server sends. Read it untracked: it is drawn once. */
export function drawFirstPicture({ props, candles, words }: PictureSource): FirstPicture {
  const { size, height = HEIGHT } = props;
  const [all, step] = [candles.all(), candles.step()];
  const { prices, times, ...still } = stillCandles(all, { size, step, height });
  const { last } = still;
  /** Writes a price, unless the tag of the newest one covers it. */
  const rowText = (y: number, price: number): string =>
    Math.abs(y - last.y) <= 19 ? "" : words.price(price);
  return {
    ...still,
    price: words.fullPrice(last.price),
    tag: words.price(last.price),
    count: Math.max(0, Math.ceil(all.length / (size ?? 1)) - 1),
    rows: prices
      .filter(({ y }) => y > EDGE.top - 6 && y < height - EDGE.bottom - 24)
      .map(({ y, price }) => ({ y, text: rowText(y, price) })),
    hours: times.map(({ x, time }) => ({ x, text: words.clock(time, step * 10) })),
  };
}

/** Finds the place of a mark in the first picture. Read it untracked, as the picture. */
export function markPlace(
  { props, candles }: PictureSource,
  [low, high]: FirstPicture["range"],
  price: number | undefined,
  time: number | undefined,
): MarkPlace {
  const place: MarkPlace = {};
  if (price !== undefined) {
    const room = (props.height ?? HEIGHT) - EDGE.bottom - EDGE.volume - EDGE.top;
    place.top = `${(EDGE.top + ((high - price) / (high - low)) * room).toFixed(1)}px`;
  }
  if (time !== undefined) {
    const groups = candles.groups();
    const index = groups.findLastIndex((candle) => candle.time <= time);
    const later = groups.length - Math.max(0, index) - 1;
    place.left = `calc(100% - ${EDGE.right + EDGE.gap + later * SLOT + SLOT / 2}px)`;
  }
  return place;
}
