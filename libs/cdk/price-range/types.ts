import type { Gesture } from "../gestures/index.tsx";
import type { MoneyFormat } from "../money/index.tsx";
import type { PriceForm } from "./graph.ts";
import type { PriceRangeValue, PriceScale, PriceSource } from "./shelf.ts";

/** One end of the range: the lowest price, or the highest. */
export type PriceEnd = "from" | "to";

/** What an app passes to `attachPriceRange` to describe the products and hear about changes. */
export interface PriceRangeOptions extends PriceScale, PriceSource, MoneyFormat {
  /** The range at the start, and after a change of the scale. */
  value: PriceRangeValue;
  /** How the products are drawn. @default "hills" */
  form?: PriceForm;
  /** How many products there are, when the app knows better: other filters, an answer of the server. */
  count?: number;
  /** Keeps people from dragging, typing and pressing keys. */
  isDisabled?: boolean;
  /** Turns off the haptic ticks at the ends of the scale. */
  isSilent?: boolean;
  /** Writes the upper field while there is no upper limit. `max` is formatted. @default (max) => `${max}+` */
  openText?: (max: string) => string;
  /** Writes how many products there are, for `[data-price-show]` and the status. */
  showText: (count: number) => string;
  /** Stands in the same places when there is no product in the range. */
  emptyText: string;
  /** Tells what a screen reader hears on a handle. `price` is formatted, `null` for an open end. */
  valueText: (end: PriceEnd, price: string | null) => string;
  /** Reports the range with every step a handle passes. */
  onChange?: (value: PriceRangeValue) => void;
  /**
   * The finger has let go, or a price was typed. Called once, when it is known where the handles go.
   */
  onChangeEnd?: (value: PriceRangeValue) => void;
  /** Reports another number of products in the range: the handles, other products or `count`. Before `onChange`. */
  onCountChange?: (count: number) => void;
  /** Reports what a finger holds, and `null` when it lets go. */
  onHold?: (ends: PriceEnd | "both" | null) => void;
}

/** Drives an attached price range from code, and lets go of it. */
export interface PriceRangeController extends Gesture {
  /** Where the handles are or are going, with `null` for an open end. */
  readonly value: PriceRangeValue;
  /** How many products there are in the range. */
  readonly count: number;
  /** Takes an event of the page that came before this was attached: `keydown`, `input`, `focusin`, `focusout`. */
  handle(event: Event): void;
  /** Opens both ends, as if somebody had pressed the button. */
  clear(): void;
  /** Opens the range as far as the nearest product. */
  nearest(): void;
  /** Shows a range that somebody else set. Ignored while a finger holds it or somebody types. */
  show(value: PriceRangeValue): void;
  /** Draws and writes everything again after another option changed. */
  refresh(): void;
  /** Stops all motion and timers, and takes the listeners off the page. */
  destroy(): void;
}
