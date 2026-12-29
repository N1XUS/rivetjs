/** The words of the pots. An app gives its own ones for another language. */
export interface MoneyPotsLabels {
  /** Name of the group of pots. */
  pots: string;
  /** Name of the group of amounts. */
  drops: string;
  /** Stands above the pots until something happens. */
  hint: string;
  /** Stands below an amount that has a goal. */
  goal: (goal: string) => string;
  /** The words of a pot for somebody who does not see it. */
  pot: (name: string, amount: string, goal: string | undefined) => string;
  /** A drop was taken out of a pot. */
  lifted: (name: string, amount: string) => string;
  /** A drop fell into another pot. */
  moved: (from: string, to: string, amount: string) => string;
  /** A drop fell back into its own pot. */
  returned: (name: string, amount: string) => string;
  /** There was nothing to take. */
  empty: (name: string) => string;
  /** `onMove` failed, and the money went back. */
  failed: (from: string, to: string, amount: string) => string;
}

const LABELS: MoneyPotsLabels = {
  pots: "Pots",
  drops: "Size of a drop",
  hint: "Drag a drop, or press two pots",
  goal: (goal) => `of ${goal}`,
  pot: (name, amount, goal) => (goal ? `${name}, ${amount} of ${goal}` : `${name}, ${amount}`),
  lifted: (name, amount) => `${amount} from ${name}. Where to?`,
  moved: (from, to, amount) => `${amount} from ${from} to ${to}`,
  returned: (name, amount) => `${amount} back in ${name}`,
  empty: (name) => `${name} is empty`,
  failed: (from, _to, amount) => `That did not work. ${amount} is back in ${from}`,
};

/** Finds a word by its name: that of the app, or ours. */
export type MoneyPotsWords = <Key extends keyof MoneyPotsLabels>(key: Key) => MoneyPotsLabels[Key];

/** Creates the lookup for the words. It reads the `labels` prop anew each time, so a change of the language is seen. */
export const createWords =
  (given: () => Partial<MoneyPotsLabels> | undefined): MoneyPotsWords =>
  (key) =>
    given()?.[key] ?? LABELS[key];
