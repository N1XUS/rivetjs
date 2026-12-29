import { formatMoney } from "@rivetjs/cdk/money";

import type { SplitBillOwnProps } from "./bill-props.ts";
import { createWords } from "./labels.ts";
import type { SplitBillWords } from "./labels.ts";

/** What two neighbors pay, for the line between them. */
export interface PairText {
  /** The name of the person before the line. */
  before: string;
  /** What that person pays, in the smallest unit. */
  beforeAmount: number;
  /** The name of the person after the line. */
  after: string;
  /** What that one pays, in the smallest unit. */
  afterAmount: number;
}

/** Everything a bill writes and says, in the language of the app. */
export interface BillWords {
  /** Finds a word by its name. */
  words: SplitBillWords;
  /** The language of the numbers. */
  locale: () => string;
  /** Writes an amount in the smallest unit with its currency. */
  money: (amount: number) => string;
  /** Finds the name of a person, empty for somebody who is gone. */
  nameOf: (id: string) => string;
  /** Says what the two people at a line pay. */
  pairText: (pair: PairText) => string;
}

/** Reads the language, the currency and the names from the live props of the root. */
export function createBillWords(
  props: Pick<SplitBillOwnProps, "currency" | "labels" | "locale" | "people">,
  nearestLocale: string,
): BillWords {
  const texts: BillWords = {
    words: createWords(() => props.labels),
    locale: () => props.locale ?? nearestLocale,
    money: (amount) => formatMoney(amount, { currency: props.currency ?? "USD", locale: texts.locale() }),
    nameOf: (id) => props.people.find((person) => person.id === id)?.name ?? "",
    pairText: ({ before, beforeAmount, after, afterAmount }) =>
      `${before} ${texts.money(beforeAmount)}, ${after} ${texts.money(afterAmount)}`,
  };
  return texts;
}
