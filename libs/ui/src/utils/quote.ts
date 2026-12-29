// A price as a number of its own: quotes have more or fewer digits than the money of a country, so they are no minor units.
import { cachedIntl } from "@rivetjs/cdk/i18n/intl-cache";

export interface QuoteFormat {
  locale: string;
  /** Digits after the decimal sign. @default 2 */
  digits?: number;
  /** ISO 4217 code. Without it the number stands alone. */
  currency?: string;
}

export const formatQuote = (price: number, { locale, digits = 2, currency }: QuoteFormat): string =>
  cachedIntl(Intl.NumberFormat, locale, {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
    ...(currency && { style: "currency" as const, currency }),
  }).format(price);
