import { groupCandles, phaseOf } from "@rivetjs/cdk/candle-chart";
import type { Candle } from "@rivetjs/cdk/candle-chart";
import { untrack } from "@rivetjs/reactivity";

import type { OwnProps } from "./root-props.ts";

const MINUTE = 6e4;

/** The candles of the app. Every function reads the live props. */
export interface CandleData {
  /** Milliseconds from one candle of the data to the next. */
  step: () => number;
  /** The past, and the candle of this moment when it is another one. */
  all: () => readonly Candle[];
  /** All candles, joined by the size of the app. */
  groups: () => readonly Candle[];
  /** The newest price, 0 without any candle. */
  price: () => number;
  /** The newest candles, newest first. Made anew with every new candle, not with every price. */
  newest: (rows: number) => readonly Candle[];
}

/** Reads the candles out of the props. */
export function createCandles(props: OwnProps): CandleData {
  const candles: CandleData = {
    step: () => Math.max(1, (props.data[1]?.time ?? MINUTE) - (props.data[0]?.time ?? 0)),
    all() {
      const { data, last } = props;
      return last && last.time > (data.at(-1)?.time ?? 0) ? [...data, last] : data;
    },
    groups() {
      const size = props.size ?? 1;
      const all = candles.all();
      return groupCandles(all, size, phaseOf(all[0]?.time ?? 0, candles.step(), size));
    },
    price: () => (props.last ?? props.data.at(-1))?.close ?? 0,
    newest(rows) {
      // Size, data and the time of the last candle count, its price does not.
      void [props.size, props.data, props.last?.time];
      return untrack(candles.groups).slice(-rows).toReversed();
    },
  };
  return candles;
}
