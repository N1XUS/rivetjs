import { dateOf } from "@rivetjs/cdk/cashflow-line";
import type { CashflowPlan } from "@rivetjs/cdk/cashflow-line";
import { cachedIntl } from "@rivetjs/cdk/i18n/intl-cache";
import { formatMoney } from "@rivetjs/cdk/money";

import { DEFAULT_LABELS } from "./labels.ts";
import type { CashflowLabel } from "./labels.ts";
import type { CashflowMonth } from "./month.ts";
import type { OwnProps } from "./root-props.ts";

/** Everything the component says, in the language and currency of the app. */
export interface CashflowWords {
  /** Finds one of the words: the one of the app, or ours. */
  label: CashflowLabel;
  /** The language that numbers and dates are written in. */
  locale: () => string;
  /** Writes an amount in the currency of the app. */
  money: (amount: number) => string;
  /** Writes the amount of nothing, which marks zero in the drawing. */
  zeroText: () => string;
  /** Writes an ISO date, long or as short as it is below the line. */
  dateText: (date: string, size: "long" | "short") => string;
  /** Writes the number of a day as a long date. */
  dayText: (day: number) => string;
  /** Says whether the money is enough, and until when. */
  headline: (plan: CashflowPlan) => string;
  /** Names the day with the least money, and how much that is. */
  lowest: (plan: CashflowPlan) => string;
  /** Says what the month comes to with a bill on this day, for screen readers. */
  describeDay: (day: number, plan: CashflowPlan) => string;
  /** The words of the bill with this id, empty when the app has no such bill. */
  describeItem: (id: string, day: number, plan: CashflowPlan) => string;
}

/** Joins the words of the app with ours. `nearest` is the language around the component. */
export function createWords(props: OwnProps, month: CashflowMonth, nearest: string): CashflowWords {
  const words: CashflowWords = {
    label: (key) => props.labels?.[key] ?? DEFAULT_LABELS[key],
    locale: () => props.locale ?? nearest,
    money: (amount) =>
      props.formatAmount
        ? props.formatAmount(amount)
        : formatMoney(amount, { currency: props.currency ?? "USD", locale: words.locale() }),
    zeroText: () =>
      props.formatAmount
        ? props.formatAmount(0)
        : formatMoney(0, { currency: props.currency ?? "USD", locale: words.locale(), trimZeros: true }),
    dateText(date, size) {
      if (props.formatDate) return props.formatDate(date, size);
      // Days have no time zone: both sides say the same.
      const format = { day: "numeric", month: size, timeZone: "UTC" } as const;
      return cachedIntl(Intl.DateTimeFormat, words.locale(), format).format(new Date(`${date}T00:00:00Z`));
    },
    dayText: (day) => words.dateText(dateOf(day), "long"),
    headline: ({ outOn }) =>
      outOn === undefined
        ? words.label("enough")(words.dayText(month.first() + month.count() - 1))
        : words.label("out")(words.dayText(outOn)),
    lowest: ({ lowest }) => words.label("lowest")(words.money(lowest.balance), words.dayText(lowest.day)),
    describeDay: (day, { outOn }) =>
      outOn === undefined
        ? words.dayText(day)
        : `${words.dayText(day)}. ${words.label("out")(words.dayText(outOn))}`,
    describeItem(id, day, plan) {
      const item = props.items.find((one) => one.id === id);
      if (!item) return "";
      if (!item.isFixed) return words.describeDay(day, plan);
      // A bill that stays has no value, only a name.
      return `${words.label("item")(item.name, words.money(item.amount))}, ${words.dayText(day)}`;
    },
  };
  return words;
}
