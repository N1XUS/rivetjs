import { clamp } from "../gestures/index.tsx";
import type { CandleReading, ChartFrame } from "./frame.ts";
import type { CandleParts } from "./parts.ts";
import { EDGE } from "./scale.ts";
import type { CandleSeries } from "./series.ts";
import type { Candle, CandleChartOptions } from "./types.ts";
import type { ChartView } from "./view.ts";

/** A place that somebody points at, in pixels of the plot. */
export interface PlotPoint {
  /** Pixels from the left edge of the plot. */
  x: number;
  /** Pixels from the top. Missing when keys read: then it is the closing price. */
  y: number | undefined;
}

/** What is read, and who is told about it. */
export interface CandleReader {
  /** Where somebody points, `null` when nobody does. */
  point: PlotPoint | null;
  /** The candle that is read as of the last frame. */
  candle: Candle | null;
  /** Reads at another place from the next frame on. */
  read(point: PlotPoint | null): void;
  /** Finds what is read in this frame. The app and the note hear of it. */
  update(frame: ChartFrame): void;
  /** Puts the range input on a candle, with the words for a screen reader. */
  describe(index: number): void;
  /** Puts the range input on the newest candle. */
  describeNewest(): void;
}

/** What the reader works with. */
interface ReaderContext {
  /** The parts, for the note and the range input. */
  parts: CandleParts;
  /** The candles that can be read. */
  series: CandleSeries;
  /** Tells which candles are on screen. */
  view: ChartView;
  /** The words of the app, and whom to tell. */
  options: CandleChartOptions;
  /** Asks for a frame when nothing was moving. */
  wake: () => void;
}

/** Creates the reader. Nothing is read at the start. */
export function createReader({ parts, series, view, options, wake }: ReaderContext): CandleReader {
  /** Finds the candle under a point. */
  const readingAt = ({ x, y }: PlotPoint, frame: ChartFrame): CandleReading => {
    const { size } = view;
    const all = series.group(size);
    const phase = series.phase(size);
    const place = view.right.at - (frame.width - x) / frame.perCandle;
    const index = clamp(Math.floor((place + phase) / size), 0, all.length - 1);
    const candle = all[index]!;
    return {
      candle,
      x: frame.x(index * size - phase + size / 2),
      y: clamp(y ?? frame.y(candle.close), EDGE.top - 6, frame.floor),
    };
  };
  const reader: CandleReader = {
    point: null,
    candle: null,
    read(point) {
      reader.point = point;
      wake();
    },
    update(frame) {
      frame.read = reader.point ? readingAt(reader.point, frame) : undefined;
      const candle = frame.read?.candle ?? null;
      if (candle !== reader.candle) {
        reader.candle = candle;
        options.onRead?.(candle);
      }
      const words = options.note(reader.candle);
      const note = parts.find("note");
      if (note && note.textContent !== words) note.textContent = words;
    },
    describe(index) {
      const all = series.group(view.size);
      const { input } = parts;
      if (!input || !all.length) return;
      input.max = String(all.length - 1);
      input.value = String(index);
      input.setAttribute("aria-valuetext", options.describe(all[index]!));
    },
    describeNewest() {
      reader.describe(Math.max(0, series.group(view.size).length - 1));
    },
  };
  return reader;
}
