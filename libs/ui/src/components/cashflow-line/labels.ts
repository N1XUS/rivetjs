/** The words of the component, to replace with those of your language. */
export interface CashflowLineLabels {
  /** Says that the money is enough. `day` is the last one shown. */
  enough: (day: string) => string;
  /** Says on which day the money is not enough. */
  out: (day: string) => string;
  /** Stands below: the day with the least money. */
  lowest: (amount: string, day: string) => string;
  /** Stands under the line in place of the date of today. */
  today: string;
  /** Name of the control that reads the line day by day. */
  line: string;
  /** Names a bill for somebody who does not see it. */
  item: (name: string, amount: string) => string;
}

/** Finds one of the words: the one of the app, or ours. */
export type CashflowLabel = <K extends keyof CashflowLineLabels>(key: K) => CashflowLineLabels[K];

export const DEFAULT_LABELS: CashflowLineLabels = {
  enough: (day) => `You make it to ${day}`,
  out: (day) => `You run out on ${day}`,
  lowest: (amount, day) => `Lowest on ${day}: ${amount}`,
  today: "Today",
  line: "Balance by day",
  item: (name, amount) => `${name}, ${amount}`,
};
