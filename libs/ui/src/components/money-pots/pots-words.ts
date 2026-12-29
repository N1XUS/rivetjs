import { formatMoney } from "@rivetjs/cdk/money";
import type { MoneyPotsEvent } from "@rivetjs/cdk/money-pots";

import { createWords } from "./labels.ts";
import type { MoneyPotsWords } from "./labels.ts";
import type { MoneyPot, MoneyPotsOwnProps } from "./pots-props.ts";

/** Everything the pots write and say, in the language of the app. */
export interface PotsWords {
  /** Finds a word by its name. */
  words: MoneyPotsWords;
  /** The language of the numbers. */
  locale: () => string;
  /** Writes an amount in the smallest unit with its currency. */
  money: (amount: number) => string;
  /** Says what is in a pot, for somebody who does not see it. */
  describe: (pot: MoneyPot, amount: number) => string;
  /** Says what has happened to a drop. */
  eventText: (event: MoneyPotsEvent) => string;
}

/** Reads the language, the currency and the names from the live props of the root. */
export function createPotsWords(props: MoneyPotsOwnProps, nearestLocale: string): PotsWords {
  const words = createWords(() => props.labels);
  /** Finds the language of the numbers: that of the app, or the nearest one. */
  const locale = (): string => props.locale ?? nearestLocale;
  /** Writes an amount the way the app does, or with the currency. */
  const money = (amount: number): string =>
    props.formatAmount?.(amount) ??
    formatMoney(amount, { currency: props.currency ?? "USD", locale: locale(), trimZeros: true });
  /** Finds the name of a pot, empty for one that is gone. */
  const nameOf = (id: string): string => props.pots.find((pot) => pot.id === id)?.name ?? "";
  const texts: PotsWords = {
    words,
    locale,
    money,
    describe: ({ name, goal }, amount) =>
      words("pot")(name, money(amount), goal === undefined ? undefined : money(goal)),
    eventText(event) {
      const name = nameOf(event.from);
      if (event.type === "refuse") return words("empty")(name);
      const amount = money(event.amount);
      if (event.type === "lift") return words("lifted")(name, amount);
      if (event.type === "return") return words("returned")(name, amount);
      return words(event.type === "move" ? "moved" : "failed")(name, nameOf(event.to), amount);
    },
  };
  return texts;
}
