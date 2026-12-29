import type { Candle } from "@rivetjs/cdk/candle-chart";

import type { PartProps } from "../../utils/part-props.ts";
import type { CandleChartLabels } from "./labels.ts";

/** What the chart shows: candles, one line, or the numbers themselves. */
export type CandleChartKind = "candles" | "line" | "table";

/** What an app passes to `CandleChart`: the prices, and how to write them. */
export interface CandleChartRootProps extends PartProps<"div"> {
  /** The past, oldest first, every candle the same length. Another array starts again. */
  data: readonly Candle[];
  /** The candle of this moment. The same `time` as the last one replaces it, a later one follows it. Set it as often as prices come. */
  last?: Candle;
  /** How many neighbours are joined into one candle: 5 makes five minutes out of one. @default 1 */
  size?: number;
  /** `"table"` shows the newest candles as numbers. @default "candles" */
  kind?: CandleChartKind;
  /** Height of the plot in pixels. @default 340 */
  height?: number;
  /** Digits after the decimal sign. @default 2 */
  digits?: number;
  /** ISO 4217 code for the price above the chart. */
  currency?: string;
  /** Language of numbers and times. @default the nearest I18nProvider */
  locale?: string;
  /** Where the clock is: `"Europe/Rome"`. @default "UTC" */
  timeZone?: string;
  /** Another way to write a price, wherever one stands. */
  formatPrice?: (price: number) => string;
  /** Another way to write a time. `step` is the distance to the next one in milliseconds: from a day on, dates are meant. */
  formatTime?: (time: number, step: number) => string;
  /** The candle under the mouse, the finger or the keys; `null` when none is read. */
  onRead?: (candle: Candle | null) => void;
  /** Turns off the haptic tick when a finger begins to read. */
  isSilent?: boolean;
  /** What is shown: the words under the price while nothing is read. */
  label?: string;
  /** Replaces our English words, all of them or some. */
  labels?: Partial<CandleChartLabels>;
  /** The layout, from the parts. @default Head and Body */
  children?: PartProps<"div">["children"];
}

/** The props the root uses itself. All others go to its element. */
export const OWN_PROPS = [
  "children",
  "class",
  "currency",
  "data",
  "digits",
  "formatPrice",
  "formatTime",
  "height",
  "isSilent",
  "kind",
  "label",
  "labels",
  "last",
  "locale",
  "onRead",
  "ref",
  "size",
  "style",
  "timeZone",
] as const;

/** The props of the root that its helpers read, each one live. */
export type OwnProps = Pick<CandleChartRootProps, (typeof OWN_PROPS)[number]>;
