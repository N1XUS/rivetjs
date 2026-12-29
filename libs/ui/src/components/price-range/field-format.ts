import { cachedIntl } from "@rivetjs/cdk/i18n/intl-cache";
import { formatMoney } from "@rivetjs/cdk/money";
import { priceFieldText } from "@rivetjs/cdk/price-range";

import type { PriceMoney, PriceRangeContextValue } from "./context.ts";

/** How the behaviour writes a price into a field. */
type FieldFormat = Parameters<typeof priceFieldText>[2];

/** Collects what decides how a field shows its price. */
export const fieldFormat = ({ label, money, scale }: PriceRangeContextValue): FieldFormat => ({
  ...money(),
  max: scale().max,
  openText: label("open"),
});

/** Makes room for the longest price, so that the fields stand still while the numbers change. */
export const fieldRoom = (context: PriceRangeContextValue): Record<`--${string}`, string> => {
  const { max } = context.scale();
  const open = priceFieldText("to", max, fieldFormat(context));
  const closed = formatMoney(max, { ...context.money(), isPlain: true, trimZeros: true });
  return { "--price-range-room": String(Math.max(open.length, closed.length)) };
};

/** Tells whether the symbol stands before the number, as in `€40`, or after it, as in `40 €`. */
export const isSymbolFirst = ({ currency, locale }: PriceMoney): boolean => {
  const format = { style: "currency", currency, currencyDisplay: "narrowSymbol" } as const;
  const types = cachedIntl(Intl.NumberFormat, locale, format)
    .formatToParts(1)
    .map(({ type }) => type);
  return types.indexOf("currency") < types.indexOf("integer");
};
