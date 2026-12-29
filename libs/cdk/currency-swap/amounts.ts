import { amountText, convertMinor, decimalSign, formatMoney } from "../money/index.tsx";
import { rollNumber, stopNumberRoll } from "../text-transition/index.tsx";
import { writeText } from "../text-transition/stage.ts";
import { currentRate } from "./sides.ts";
import type { Side, SidePair } from "./sides.ts";
import type { CurrencySwapOptions } from "./types.ts";

const NEXT_DIGIT = 34;

/** The amount as people read it, without a currency. */
export const plainAmount = ({ amount, currency }: Side, { locale }: CurrencySwapOptions): string =>
  formatMoney(amount, { currency, locale, isPlain: true });

/** The amount as somebody would have typed it. */
export const typedAmount = ({ amount, currency }: Side, { locale }: CurrencySwapOptions): string =>
  amountText(amount, currency).replace(".", decimalSign(locale));

/** Works out the amount of the other side. `base` is the one that stays as it is. */
export function convertFrom(base: Side, sides: SidePair, options: CurrencySwapOptions): void {
  const other = base === sides.first ? sides.second : sides.first;
  const rate = currentRate(sides, options);
  /** Turns the amount of the base into the other currency. */
  const convert = (by: number): number => convertMinor(base.amount, by, base.currency, other.currency);
  if (base === sides.paying) other.amount = convert(rate);
  else other.amount = rate ? convert(1 / rate) : 0;
}

/** Shows the amount of a side after a delay. A field with the focus keeps what is typed in it. */
export function writeAmount(side: Side, options: CurrencySwapOptions, delay = 0): void {
  const { amount, element, field, text } = side;
  const isEdited = field !== null && field === element.ownerDocument.activeElement;
  const next = plainAmount(side, options);
  if (text && isEdited) {
    stopNumberRoll(text);
    writeText(text, next);
  } else if (text) {
    const decimal = decimalSign(options.locale);
    rollNumber(text, next, { motion: "step", stagger: NEXT_DIGIT, delay, decimal, value: amount });
  }
  element.style.setProperty("--currency-swap-length", String(next.length));
  if (field && !isEdited) field.value = typedAmount(side, options);
}
