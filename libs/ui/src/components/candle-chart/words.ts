import type { Candle } from "@rivetjs/cdk/candle-chart";
import { cachedIntl } from "@rivetjs/cdk/i18n/intl-cache";

import { formatQuote } from "../../utils/quote.ts";
import { DEFAULT_LABELS } from "./labels.ts";
import type { CandleChartLabels } from "./labels.ts";
import type { OwnProps } from "./root-props.ts";

const DAY = 864e5;

/** Everything the chart says, in the language of the app. Every function reads the live props. */
export interface CandleWords {
  /** Finds one of the words: the one of the app, or ours. */
  label: (key: keyof CandleChartLabels) => string;
  /** The language that numbers and times are written in. */
  locale: () => string;
  /** Writes a price without its currency. */
  price: (price: number) => string;
  /** Writes a price with its currency, as it stands above the chart. */
  fullPrice: (price: number) => string;
  /** Writes a price beside the plot, with only the digits its neighbours differ in. */
  axisPrice: (price: number, step: number) => string;
  /** Writes a time, or a date when the next one is a day away or more. */
  clock: (time: number, step: number) => string;
  /** Reads a whole candle out: its time and four prices. */
  candle: (candle: Candle, step: number) => string;
}

/** Joins the words of the app with ours. `nearest` is the language around the chart. */
export function createWords(props: OwnProps, nearest: string): CandleWords {
  const words: CandleWords = {
    label: (key) => props.labels?.[key] ?? DEFAULT_LABELS[key],
    locale: () => props.locale ?? nearest,
    price: (price) =>
      props.formatPrice?.(price) ?? formatQuote(price, { locale: words.locale(), digits: props.digits }),
    fullPrice: (price) =>
      props.formatPrice?.(price) ??
      formatQuote(price, { locale: words.locale(), digits: props.digits, currency: props.currency }),
    axisPrice(price, step) {
      const needed = Math.max(0, Math.ceil(-Math.log10(step)));
      const digits = Math.min(props.digits ?? 2, needed);
      return props.formatPrice?.(price) ?? formatQuote(price, { locale: words.locale(), digits });
    },
    clock(time, step) {
      const own = props.formatTime?.(time, step);
      if (own !== undefined && own !== null) return own;
      const format: Intl.DateTimeFormatOptions =
        step >= DAY
          ? { day: "numeric", month: "short" }
          : { hour: "2-digit", minute: "2-digit", hourCycle: "h23" };
      const options = { timeZone: props.timeZone ?? "UTC", ...format };
      return cachedIntl(Intl.DateTimeFormat, words.locale(), options).format(time);
    },
    candle: (candle, step) =>
      [
        words.clock(candle.time, step),
        ...(["open", "high", "low", "close"] as const).map(
          (key) => `${words.label(key)} ${words.price(candle[key])}`,
        ),
      ].join(" · "),
  };
  return words;
}
