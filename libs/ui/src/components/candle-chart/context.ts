import type { Candle, CandleChartController } from "@rivetjs/cdk/candle-chart";
import { createContext, useContext } from "@rivetjs/reactivity";

import type { CandleData } from "./candles.ts";
import type { FirstPicture, MarkPlace } from "./first-picture.ts";
import type { CandleChartKind } from "./root-props.ts";
import type { CandleWords } from "./words.ts";

/** What `useCandleChart()` gives a component of yours inside. */
export interface CandleChartState {
  /** The candle under the mouse, the finger or the keys. */
  reading: () => Candle | null;
  /** The newest price, as the app gave it. */
  price: () => number;
  /** The newest candle is off to the right. */
  isAway: () => boolean;
  /** Goes back to the newest candle and stays with it. */
  now: () => void;
  /** About the middle: 1.5 is closer, 1 / 1.5 further away. */
  zoom: (by: number) => void;
}

/** What the root shares with its parts, more than an app gets. */
export interface CandleChartContextValue {
  /** The same as `useCandleChart` gives an app. */
  chart: CandleChartState;
  /** The candles of the app, from the live props. */
  candles: CandleData;
  /** Everything the chart says, in the language of the app. */
  words: CandleWords;
  /** What is shown, as the app says it. */
  label: () => string | undefined;
  /** Whether candles, a line or the table are on show. */
  kind: () => CandleChartKind;
  /** The picture the server sends, with its words. */
  first: FirstPicture;
  /** Where a mark stands in the first picture. */
  placeOf: (price: number | undefined, time: number | undefined) => MarkPlace;
  /** The behaviour, attached when somebody asks for it first. */
  attach: () => CandleChartController | undefined;
  /** There is another part to look at. */
  refresh: () => void;
  /** Whether the canvas has taken over, or is about to. */
  hasBegun: () => boolean;
}

export const CandleContext = createContext<CandleChartContextValue | null>(null);

/** Gives a part what the root shares, and names the part when there is no root. */
export const useCandles = (part: string): CandleChartContextValue => {
  const context = useContext(CandleContext);
  if (!context) throw new Error(`${part} outside CandleChart`);
  return context;
};

/** What is read, and what can be done with the chart, for a component of yours inside. */
export const useCandleChart = (): CandleChartState => useCandles("useCandleChart").chart;
