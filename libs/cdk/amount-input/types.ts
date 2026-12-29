import type { AmountText, MoneyFormat } from "../money/index.tsx";

/** Where an amount stands on its way: typed, sent off, or arrived. */
export type AmountInputState = "idle" | "sending" | "sent";

/** What an app passes to `attachAmountInput`. Every option is read when it is needed, so it may change. */
export interface AmountInputOptions extends MoneyFormat {
  /** What there is to send, in the smallest unit. More than that cannot be sent. */
  balance?: number;
  /** How many digits fit before the decimal sign. @default 7 */
  maxLength?: number;
  /** Keeps people from typing and sending. `show` still works. */
  isDisabled?: boolean;
  /** Turns off the haptic ticks for keys, sending and refusals. */
  isSilent?: boolean;
  /** Called with every key. `amount` is in the smallest unit, `text` what was typed: `"12."`. */
  onChange?: (amount: number, text: AmountText) => void;
  /** Runs once per press. The button waits for the promise; a rejected one keeps the amount and gives the button back. */
  onSend?: (amount: number) => unknown;
  /** Reports each step. `error` comes with `"idle"` after a rejected promise. */
  onStateChange?: (state: AmountInputState, error?: unknown) => void;
  /** Milliseconds until the result closes by itself; `0` leaves that to the person. @default 4200 */
  closeAfter?: number;
}

/** Drives an attached amount input from code, and lets go of it. */
export interface AmountInputController {
  /** The amount on the page, in the smallest unit. */
  readonly amount: number;
  /** What was typed for the amount, such as `"12."`. */
  readonly text: AmountText;
  /** Where the amount stands at this moment. */
  readonly state: AmountInputState;
  /** Takes a `pointerdown` or `click` event on the keypad. The same event twice counts once. */
  press(event: Event): void;
  /** Reads the field again, after an `input` event of it. */
  input(): void;
  /** Types one key: `"0"` to `"9"`, `"."`, `"back"`. Several digits, `"00"`, are typed together or not at all. */
  type(key: string): void;
  /** Takes a whole amount at once, as if it had been typed: a preset, or all there is. */
  take(amount: number): void;
  /** Shows an amount that somebody else changed, without reporting it. */
  show(amount: number): void;
  /** Draws everything again after currency, language, balance or `isDisabled` changed. */
  refresh(): void;
  /** Sends the amount, when there is one and it is not too much. */
  send(): void;
  /** Closes the result, ready for the next amount. */
  close(): void;
  /** Stops all motion and timers and removes the listeners. */
  destroy(): void;
}
