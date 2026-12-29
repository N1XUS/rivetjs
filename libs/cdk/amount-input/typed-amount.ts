import { cleanAmount, currencyDigits, readAmount, typeAmount } from "../money/index.tsx";
import type { AmountText, TypingLimits } from "../money/index.tsx";
import type { AmountInputOptions } from "./types.ts";

const SEVERAL_DIGITS = /^\d{2,}$/;

/** What was typed, and what it means for the currency and the balance. */
export interface TypedAmount {
  /** The digits as they were typed, such as `"12."`. */
  text: AmountText;
  /** The same as a number of the smallest unit. */
  readonly value: number;
  /** Whether it is more than the balance has. */
  readonly isOver: boolean;
  /** Whether it can be sent as it stands. */
  readonly canBeSent: boolean;
  /** Makes an amount of any text, written the way of a language. */
  read(input: string, locale: string | undefined): AmountText;
  /** The text after one more key, or `null` when the key does not fit. */
  withKey(key: string): AmountText | null;
}

/** Holds the typed text and checks it against the options, which may change at any time. */
export function createTypedAmount(options: AmountInputOptions): TypedAmount {
  /** Tells how many digits fit before and after the decimal sign. */
  const limits = (): TypingLimits => ({
    digits: currencyDigits(options.currency),
    maxLength: options.maxLength,
  });
  const amount: TypedAmount = {
    text: "",
    get value() {
      return readAmount(amount.text, options.currency);
    },
    get isOver() {
      return options.balance !== undefined && amount.value > options.balance;
    },
    get canBeSent() {
      return !options.isDisabled && amount.value > 0 && !amount.isOver;
    },
    read: (input, locale) => cleanAmount(input, { ...limits(), locale }),
    withKey(key) {
      const keys = SEVERAL_DIGITS.test(key) ? [...key] : [key];
      let text: AmountText | null = amount.text;
      for (const one of keys) if (text !== null) text = typeAmount(text, one, limits());
      return text;
    },
  };
  return amount;
}
