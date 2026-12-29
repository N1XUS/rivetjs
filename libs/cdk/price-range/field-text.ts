import { currencyDigits, formatMoney } from "../money/index.tsx";
import type { MoneyFormat } from "../money/index.tsx";
import type { PriceScale } from "./shelf.ts";
import type { PriceEnd, PriceRangeOptions } from "./types.ts";

/** What decides how a price looks in a field. */
type FieldFormat = MoneyFormat & Pick<PriceScale, "max"> & Pick<PriceRangeOptions, "openText">;

/** Writes a price the way a field shows it: without a currency, and with a "+" for the open upper end. */
export function priceFieldText(end: PriceEnd, price: number, options: FieldFormat): string {
  const { currency, locale, max, openText } = options;
  const text = formatMoney(Math.min(price, max), { currency, locale, isPlain: true, trimZeros: true });
  if (end === "from" || price < max) return text;
  return openText?.(text) ?? `${text}+`;
}

/** Tells how many decimals people can type: none when the steps are whole. */
export const priceFieldDigits = ({ step, currency }: Pick<PriceScale, "step"> & MoneyFormat): number => {
  const digits = currencyDigits(currency);
  return step % 10 ** digits === 0 ? 0 : digits;
};
