/** What everybody pays, in the smallest unit. Who does not take part is not in it. */
export type SplitBillValue = Readonly<Record<string, number>>;

/** What an app passes to `attachSplitBill`. All of it is read anew whenever it is needed. */
export interface SplitBillOptions {
  /** What there is to pay, in the smallest unit. */
  total: number;
  /** Everybody who can take part, in the order of the bar. After a change, and when the page has their parts, call `refresh()`. */
  people: readonly string[];
  /** The smallest step of a line, in the smallest unit. @default 10 */
  step?: number;
  /** How an amount is written. */
  format: (amount: number) => string;
  /** The decimal sign that `format` writes. @default "." */
  decimal?: string;
  /** Names a line for a screen reader. It gets the people before and after it. */
  handleLabel: (before: string, after: string) => string;
  /** Says what the people before and after a line pay. */
  handleText: (before: string, beforeAmount: number, after: string, afterAmount: number) => string;
  /** With every change, also while a finger moves a line. */
  onChange?: (value: SplitBillValue) => void;
  /** The finger let go, a key or a button was pressed. */
  onChangeEnd?: (value: SplitBillValue) => void;
  /** The last one wanted to leave. */
  onRefuse?: (id: string) => void;
  /** Whether nobody can change anything right now. */
  isDisabled?: boolean;
  /** Leaves out the ticks in the hand. */
  isSilent?: boolean;
}

/** Drives an attached bill from code, and lets go of it. */
export interface SplitBillController {
  /** What everybody pays right now. */
  readonly value: SplitBillValue;
  /** Takes a `pointerdown` on a line that came before the controller, or a `click` on a person. */
  press(event: PointerEvent | MouseEvent): void;
  /** Takes a `keydown` on a line. */
  key(event: KeyboardEvent): void;
  /** Lets somebody join or leave. The last one cannot leave. */
  toggle(id: string): void;
  /** This one pays `amount`, and the others share the rest as they shared before. Somebody who did not take part does now. */
  setAmount(id: string, amount: number): void;
  /** Everybody who takes part pays the same. */
  even(): void;
  /** Shows other amounts, without a report. */
  show(value: SplitBillValue): void;
  /**
   * Another total, another language, other people. Somebody new does not take part yet; what somebody paid who is gone, the others share
   * as they shared the rest. Reports the new amounts when they are different.
   */
  refresh(): void;
  /** Stops all motion and lets go of the lines. */
  destroy(): void;
}
