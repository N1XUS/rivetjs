/** What a side is right now: the one that is paid, or the one that is received. */
export type CurrencyRole = "pay" | "get";

/** What is paid, in which currency, and what is received. */
export interface CurrencySwapValue {
  /** ISO 4217 code of the currency that is paid. */
  from: string;
  /** ISO 4217 code of the currency that is received. */
  to: string;
  /** What is paid, in the smallest unit of `from`. */
  amount: number;
}

/** What people see, whoever changed it. */
export interface CurrencySwapView {
  /** The value that is on the page now. */
  value: CurrencySwapValue;
  /** What is received, in the smallest unit of `to`. */
  received: number;
  /** Whether the side that stood first when this was attached is the one that is received now. */
  isTurned: boolean;
}

/** What an app passes to `attachCurrencySwap` to give rates and hear about changes. */
export interface CurrencySwapOptions {
  /** What is shown at the start. Without it the fields are read. */
  value?: CurrencySwapValue;
  /** Language the numbers are written in. @default "en-US" */
  locale?: string;
  /** Tells how much of `to` one `from` is. */
  rate: (from: string, to: string) => number;
  /** Gives the rate of the last days, oldest first. */
  trend?: (from: string, to: string) => readonly number[];
  /** How many digits fit before the decimal sign. @default 9 */
  maxLength?: number;
  /** Keeps people from typing, turning and picking. `show` still works. */
  isDisabled?: boolean;
  /** Turns off the haptic ticks for turns and picks. */
  isSilent?: boolean;
  /** Names a field for screen readers. It is asked again when the sides change. */
  fieldLabel?: (currency: string, role: CurrencyRole) => string;
  /** Called while a coin with `data-currency-face` stands on its edge: now its picture can change. */
  onFace?: (side: HTMLElement, currency: string) => void;
  /** Reports what is shown now, whoever changed it. Comes before `onChange`. */
  onView?: (view: CurrencySwapView) => void;
  /** Reports what a person changed. `received` is in the smallest unit of `to`. */
  onChange?: (value: CurrencySwapValue, received: number) => void;
}

/** Drives an attached currency swap from code, and lets go of it. */
export interface CurrencySwapController {
  /** What is paid and received at this moment. */
  readonly value: CurrencySwapValue;
  /** The amount that is received, in the smallest unit of its currency. */
  readonly received: number;
  /** Takes a `click` event on the button between the sides or on a pick. */
  press(event: Event): void;
  /** Takes the `focus`, `blur` and `input` events of the two fields. */
  edit(event: Event): void;
  /** Lets both sides change places, with their currencies and amounts. */
  swap(): void;
  /**
   * Puts another currency on one side, `"get"` if nothing is said. The other side keeps its amount. The currency of the other side
   * turns both around.
   */
  pick(currency: string, role?: CurrencyRole): void;
  /** Sets an amount like typing it: in the smallest unit of the currency of that side, `"pay"` if nothing is said. */
  setAmount(amount: number, role?: CurrencyRole): void;
  /** Shows a value that somebody else changed, without reporting it. */
  show(value: CurrencySwapValue): void;
  /** Works everything out again after the rate or the language changed. */
  refresh(): void;
  /** Stops all motion and timers and hands the sides back to CSS. */
  destroy(): void;
}
