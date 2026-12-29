import { cachedIntl } from "@rivetjs/cdk/i18n/intl-cache";
import type { BookOrder } from "@rivetjs/cdk/order-book";

import { formatQuote } from "../../utils/quote.ts";
import { DEFAULT_LABELS } from "./labels.ts";
import type { OrderBookLabels } from "./labels.ts";

/** Below this an amount is written with as many digits as it needs to be seen. */
const SMALL = 0.001;

/** The props that say how numbers and words are written. */
export interface WriterProps {
  /** Digits after the decimal sign of a price. @default 2 */
  digits?: number;
  /** Digits after the decimal sign of an amount, always as many. @default as many as it has, up to 3, more for one far below 1 */
  amountDigits?: number;
  /** Another way to write a price. */
  formatPrice?: (price: number) => string;
  /** Another way to write an amount: `0.42 BTC`. */
  formatAmount?: (amount: number) => string;
  /** ISO 4217 code of what an order costs. */
  currency?: string;
  /** Language that the numbers are written in. @default the nearest I18nProvider */
  locale?: string;
  /** Replaces our English words, all of them or some. */
  labels?: Partial<OrderBookLabels>;
}

/** Writes the numbers and words of one book, on the server and in the page alike. */
export interface BookWriter {
  /** The language the numbers are written in. */
  locale: () => string;
  /** Looks up a text: the one of the app, or ours. */
  label: <K extends keyof OrderBookLabels>(key: K) => OrderBookLabels[K];
  /** Writes a price with its digits. */
  price: (value: number) => string;
  /** Writes how much waits at a level. */
  amount: (value: number) => string;
  /** Says what an order comes to, or how far the sides are apart. */
  words: (order: BookOrder | null, gap: number) => string;
  /** Everything that decides how a number is written. Another list: all numbers change. */
  style: () => readonly unknown[];
}

/** Creates the writer from the live props of the root. */
export function createWriter(props: WriterProps, nearestLocale: string): BookWriter {
  /** The language for numbers: the prop, or the one around the component. */
  const locale = (): string => props.locale ?? nearestLocale;

  /** The digits of an amount: as many as the app wants, else as many as it needs. */
  const amountFormat = (value: number): Intl.NumberFormatOptions => {
    const digits = props.amountDigits;
    if (digits !== undefined) return { minimumFractionDigits: digits, maximumFractionDigits: digits };
    return value && Math.abs(value) < SMALL ? { maximumSignificantDigits: 3 } : {};
  };

  const writer: BookWriter = {
    locale,
    label: (key) => props.labels?.[key] ?? DEFAULT_LABELS[key],
    price: (value) =>
      props.formatPrice?.(value) ?? formatQuote(value, { locale: locale(), digits: props.digits }),
    amount: (value) =>
      props.formatAmount?.(value) ??
      cachedIntl(Intl.NumberFormat, locale(), amountFormat(value)).format(value),
    words(order, gap) {
      if (!order) return writer.label("gap")(writer.price(gap));
      const cost = formatQuote(order.cost, { locale: locale(), currency: props.currency });
      return writer.label(order.side)(writer.amount(order.amount), cost);
    },
    style: () => [props.digits, props.amountDigits, props.formatPrice, props.formatAmount, locale()],
  };
  return writer;
}
