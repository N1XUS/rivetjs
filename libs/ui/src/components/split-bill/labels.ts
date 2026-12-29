/** What one person pays, as text. */
export interface SplitBillShare {
  /** The name of the person, as the app gives it. */
  name: string;
  /** What they pay, with its currency. */
  amount: string;
}

/** The words of a bill. An app gives its own ones for another language. */
export interface SplitBillLabels {
  /** The button that makes all parts the same. */
  even: string;
  /** Name of the group of people. */
  people: string;
  /** Name of the line between two people. */
  between: (before: string, after: string) => string;
  /** The last person was pressed. */
  last: string;
  /** What everybody pays now, after a button. @default "You $30.00, Mia $30.00" */
  said: (parts: readonly SplitBillShare[]) => string;
}

const LABELS: SplitBillLabels = {
  even: "Split evenly",
  people: "Who pays",
  between: (before, after) => `Between ${before} and ${after}`,
  last: "Somebody has to pay",
  said: (parts) => parts.map(({ name, amount }) => `${name} ${amount}`).join(", "),
};

/** Finds a word by its name: that of the app, or ours. */
export type SplitBillWords = <Key extends keyof SplitBillLabels>(key: Key) => SplitBillLabels[Key];

/** Creates the lookup for the words. It reads the `labels` prop anew each time, so a change of the language is seen. */
export const createWords =
  (given: () => Partial<SplitBillLabels> | undefined): SplitBillWords =>
  (key) =>
    given()?.[key] ?? LABELS[key];
