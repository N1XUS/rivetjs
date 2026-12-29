/** The prices of one stretch of time. */
export interface Candle {
  /** When it began, in milliseconds since 1970. */
  time: number;
  /** The first price of its time. */
  open: number;
  /** The highest price of its time. */
  high: number;
  /** The lowest price of its time. */
  low: number;
  /** The last price of its time. */
  close: number;
  /** How much was traded. Drawn as low bars at the bottom. */
  volume?: number;
}

/** What an app gives the chart. Every member is read when it is needed, so getters stay live. */
export interface CandleChartOptions {
  /** The past, oldest first. Read again when it is another array. */
  data: readonly Candle[];
  /** The candle of this moment. The same `time` as the last one replaces it, a later one follows it. */
  last?: Candle;
  /** Milliseconds one candle of the data lasts. @default the distance of the first two */
  step?: number;
  /** How many neighbours are joined into one. @default 1 */
  size?: number;
  /** One line through the closing prices instead of candles. */
  isLine?: boolean;
  /** The price as text above the chart. */
  format: (price: number) => string;
  /** A price in a tag beside the plot, where there is room for a few digits. @default format */
  formatPrice?: (price: number) => string;
  /** The decimal sign that `format` writes. @default "." */
  decimal?: string;
  /** A price on the axis; `step` is the distance to the next one. */
  formatAxis: (price: number, step: number) => string;
  /** A time below; `step` is the distance to the next one, in milliseconds. */
  formatTime: (time: number, step: number) => string;
  /** The words under the price: what is read, or the name of the chart. */
  note: (candle: Candle | null) => string;
  /** One candle for somebody who does not see it. */
  describe: (candle: Candle) => string;
  /** Another candle is read, or `null` when none is read any more. */
  onRead?: (candle: Candle | null) => void;
  /** The newest candle went off to the right, or is back. */
  onAway?: (isAway: boolean) => void;
  /** Turns off the haptic tick when a finger begins to read. */
  isSilent?: boolean;
}

/** What `attachCandleChart` returns to move, zoom and read the chart. */
export interface CandleChartController {
  /** The candle that is read now, `null` without one. */
  readonly reading: Candle | null;
  /** The candles on screen, as they are grouped now. */
  visible(): Candle[];
  /** Hand over a `pointerdown` that came before the controller. */
  press(event: PointerEvent): void;
  /** `pointermove` and `pointerleave` of a mouse. */
  hover(event: PointerEvent): void;
  /** `keydown` of the range input: plus and minus zoom, Escape ends reading. */
  key(event: KeyboardEvent): void;
  /** `input` of the range input: reads the candle it stands on. */
  input(): void;
  /** `blur` of the range input: ends reading. */
  blur(): void;
  /** Zooms about the middle: 1.5 is closer, 1 / 1.5 further away. */
  zoom(by: number): void;
  /** Goes back to the newest candle and stays with it. */
  now(): void;
  /** New prices, another size, a line. Costs nothing until the next frame. */
  refresh(): void;
  /** Lets go of the elements, the listeners and the frame loop. */
  destroy(): void;
}
