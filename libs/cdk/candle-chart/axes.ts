import { clamp } from "../gestures/index.tsx";
import type { Brush } from "./brush.ts";
import type { ChartFrame } from "./frame.ts";
import { EDGE, priceStep, timeStep } from "./scale.ts";
import type { CandleSeries } from "./series.ts";
import type { CandleChartOptions } from "./types.ts";

/** Room in pixels that a price needs to its neighbour above and below. */
const PRICE_ROOM = 19;
/** Room in pixels that a time needs beside the one that is read. */
const TIME_ROOM = 54;
/** Pixels from the bottom of the canvas to the middle of the times. */
const TIME_BASE = 13;

/** Draws the rows of round prices. A price makes room for the tags beside it. */
export function drawPrices(brush: Brush, frame: ChartFrame, options: CandleChartOptions): void {
  const { context, color } = brush;
  const { floor, high, lastY, low, read, width } = frame;
  const step = priceStep(high - low);
  for (let n = Math.ceil(low / step); n * step < high; n++) {
    const y = frame.y(n * step);
    if (y < EDGE.top - 6 || y > floor - 24) continue;
    context.strokeStyle = color.line;
    context.beginPath();
    context.moveTo(0, y);
    context.lineTo(width, y);
    context.stroke();
    context.fillStyle = color.muted;
    const isFree = Math.abs(y - lastY) > PRICE_ROOM && !(read && Math.abs(y - read.y) < PRICE_ROOM);
    if (isFree) context.fillText(options.formatAxis(n * step, step), width + 10, y);
  }
}

/** What the row of times is drawn from. */
interface TimeRow {
  /** One frame of the chart, with what is read. */
  frame: ChartFrame;
  /** The candles, whose times are written. */
  series: CandleSeries;
  /** The place at the right edge of the plot. */
  right: number;
  /** Writes the times in the words of the app. */
  options: CandleChartOptions;
}

/** Draws the times below, each at the first candle after a round time. */
export function drawTimes({ context, color }: Brush, { frame, series, right, options }: TimeRow): void {
  const { floor, perCandle, read, width } = frame;
  const { base, step } = series;
  const every = timeStep(step, perCandle);
  context.textAlign = "center";
  context.fillStyle = color.muted;
  const first = Math.max(1, Math.floor(right - width / perCandle));
  const last = Math.min(base.length - 1, Math.ceil(right));
  for (let i = first; i <= last; i++) {
    const { time } = base[i]!;
    if (Math.floor(time / every) === Math.floor(base[i - 1]!.time / every)) continue;
    const x = frame.x(i);
    const isFree = x > 24 && x < width - 20 && !(read && Math.abs(x - read.x) < TIME_ROOM);
    if (isFree) context.fillText(options.formatTime(time, every), x, floor + EDGE.bottom - TIME_BASE);
  }
}

/** What the tags beside and below the plot are drawn from. */
interface TagRow {
  /** One frame of the chart, with what is read. */
  frame: ChartFrame;
  /** The newest price as it is shown. */
  last: number;
  /** Milliseconds that one base candle lasts. */
  step: number;
  /** Writes prices and times in the words of the app. */
  options: CandleChartOptions;
}

/** Draws the newest price across the plot, then the lines that cross where somebody reads. */
export function drawTags(brush: Brush, { frame, last, step, options }: TagRow): void {
  const { color, context } = brush;
  const { floor, lastY, read, width: plot } = frame;
  /** Writes a price as short as a tag needs it. */
  const priceText = options.formatPrice ?? options.format;
  const [x, width] = [plot + 4 + (EDGE.right - 10) / 2, EDGE.right - 10];
  if (lastY > EDGE.top - 10 && lastY < floor) {
    const fill = frame.isLastUp ? color.up : color.down;
    brush.dashed([2, 4], fill, [0, lastY, plot, lastY]);
    const isFree = !read || Math.abs(lastY - read.y) > 22;
    if (isFree) brush.tag({ x, y: lastY, width, fill, text: priceText(last) });
  }
  if (!read) return;
  brush.dashed([3, 4], color.muted, [read.x, EDGE.top - 6, read.x, floor], [0, read.y, plot, read.y]);
  brush.tag({ x, y: read.y, width, fill: color.ink, text: priceText(frame.priceAt(read.y)) });
  const text = options.formatTime(read.candle.time, step);
  const own = context.measureText(text).width + 20;
  const middle = clamp(read.x, own / 2, plot - own / 2);
  brush.tag({ x: middle, y: floor + EDGE.bottom - TIME_BASE, width: own, fill: color.ink, text });
}
