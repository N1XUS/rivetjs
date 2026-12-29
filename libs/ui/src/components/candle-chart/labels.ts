/** The words of the component, to replace with those of your language. */
export interface CandleChartLabels {
  /** Name of the control that reads the chart candle by candle. */
  chart: string;
  /** The button that goes back to the newest candle. */
  now: string;
  /** Head of the column with the times. */
  time: string;
  /** The first price of a candle, also in the table. */
  open: string;
  /** The highest price of a candle, also in the table. */
  high: string;
  /** The lowest price of a candle, also in the table. */
  low: string;
  /** The last price of a candle, also in the table. */
  close: string;
}

export const DEFAULT_LABELS: CandleChartLabels = {
  chart: "Prices, candle by candle",
  now: "Back to now",
  time: "Time",
  open: "Open",
  high: "High",
  low: "Low",
  close: "Close",
};
