import { cachedIntl } from "@rivetjs/cdk/i18n/intl-cache";

import { formatQuote } from "../../utils/quote.ts";
import { DEFAULT_LABELS } from "./labels.ts";
import type { PriceTickerLabels } from "./labels.ts";
import type { OwnProps } from "./root-props.ts";

/** Everything the list says, in the language of the app. Every function reads the live props. */
export interface TickerWords {
  /** Finds one of the words: the one of the app, or ours. */
  label: (key: keyof PriceTickerLabels) => string;
  /** The language that the numbers are written in. */
  locale: () => string;
  /** Writes a price with its currency, if there is one. */
  price: (price: number) => string;
  /** Writes a change as percent with its sign: 0.018 is "+1.8%". */
  change: (share: number) => string;
}

/** Joins the words of the app with ours. `nearest` is the language around the list. */
export function createWords(props: OwnProps, nearest: string): TickerWords {
  const words: TickerWords = {
    label: (key) => props.labels?.[key] ?? DEFAULT_LABELS[key],
    locale: () => props.locale ?? nearest,
    price: (price) =>
      formatQuote(price, { locale: words.locale(), digits: props.digits, currency: props.currency }),
    change: (share) =>
      cachedIntl(Intl.NumberFormat, words.locale(), {
        style: "percent",
        minimumFractionDigits: 1,
        maximumFractionDigits: 1,
        signDisplay: "exceptZero",
      }).format(share),
  };
  return words;
}
