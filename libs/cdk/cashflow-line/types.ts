import type { CashflowInput, CashflowMove, CashflowPlan } from "./plan.ts";

/** Money that comes in or goes out on one day of the month. */
export interface CashflowLineItem extends CashflowMove {
  /** Keeps it on its day, such as a salary. */
  isFixed?: boolean;
}

/** The day somebody reads, with the bill in the hand if there is one. */
export interface CashflowReading {
  /** Number of the day the bubble speaks about. */
  day: number;
  /** The bill that is dragged, missing when only the line is read. */
  id?: string;
}

/** The month of an app, and what it wants to hear about it. */
export interface CashflowLineOptions extends Omit<CashflowInput, "moves"> {
  /** What is on its day already (up to today) only counts; everything after today stands on the line. */
  items: readonly CashflowLineItem[];
  /** Writes an amount the way people read it. */
  format: (amount: number) => string;
  /** Writes the number of a day as a date. */
  formatDay: (day: number) => string;
  /** The words of a bill on its day for somebody who does not see it. */
  describe: (id: string, day: number, plan: CashflowPlan) => string;
  /** Called with every day a bill passes, also while a finger moves it. */
  onPlan?: (plan: CashflowPlan) => void;
  /** The day in the bubble: under the pointer, or of the bill `id` in the hand. `null` when the bubble leaves. */
  onRead?: (reading: CashflowReading | null) => void;
  /** Called when the finger let go of a bill, or a key moved it. */
  onMove?: (id: string, day: number) => void;
  /** Keeps every bill on its day. The line can still be read. */
  isDisabled?: boolean;
  /** Turns off the haptic ticks while a bill passes days. */
  isSilent?: boolean;
}

/** What `attachCashflowLine` gives back to steer the line. */
export interface CashflowLineController {
  /** The month as it comes out right now. */
  readonly plan: CashflowPlan;
  /** The day of every item, by id. */
  readonly days: Readonly<Record<string, number>>;
  /** Takes a `pointerdown` that came before the controller was there. */
  press(event: PointerEvent): void;
  /** Reads the line under a mouse that moves over it. */
  hover(event: PointerEvent): void;
  /** Takes a `keydown` on a bill or on the range input. */
  key(event: KeyboardEvent): void;
  /** Takes the `input` event of the range input. */
  input(): void;
  /** Takes the `blur` event of the range input. */
  blur(): void;
  /** Reads other items, another balance or another language. The elements of new items are in the page by then. */
  refresh(): void;
  /** Stops the drawing and lets go of all elements. */
  destroy(): void;
}
