/** The words of the component, to replace with those of your language. */
export interface CurrencySwapLabels {
  /** Stands over the side that is paid, and names its field. */
  pay: string;
  /** Stands over the side that is received, and names its field. */
  get: string;
  /** Name of the button between the sides. */
  swap: string;
  /** Name of the group of currencies. */
  currencies: string;
  /** Under the rate, while it is held. */
  held: (seconds: number) => string;
  /** Under the rate, while `onExpire` runs. */
  loading: string;
  /** On the button that tries again after `onExpire` was rejected. */
  failed: string;
}

export const DEFAULT_LABELS: CurrencySwapLabels = {
  pay: "You pay",
  get: "You get",
  swap: "Swap currencies",
  currencies: "Currency you get",
  held: (seconds) => `Held for ${seconds} ${seconds === 1 ? "second" : "seconds"}`,
  loading: "Getting a new rate",
  failed: "No new rate. Try again",
};

/** Writes out the name of a currency in a language, such as "US Dollar". */
export const currencyName = (currency: string, locale: string): string =>
  new Intl.DisplayNames(locale, { type: "currency" }).of(currency) ?? currency;
