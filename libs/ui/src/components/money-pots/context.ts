import type { MoneyPotsController } from "@rivetjs/cdk/money-pots";
import { createContext, useContext } from "@rivetjs/reactivity";

import type { MoneyPotsWords } from "./labels.ts";
import type { MoneyPot } from "./pots-props.ts";

/** What `useMoneyPots()` gives a component of yours inside. */
export interface MoneyPotsControls {
  /** What is in this pot now, in the smallest unit. A drop in the air is in none. */
  amount: (id: string) => number;
  /** The pot a drop was taken from. */
  held: () => string | null;
  /** What happened last, in words; empty at the start. */
  message: () => string;
  /** Takes a drop out of this pot, or lets the one in the air fall into it. */
  choose: (id: string) => void;
  /** Moves money the way two presses do. Without an amount one drop. `true` when it arrived and `onMove` agreed. */
  move: (from: string, to: string, amount?: number) => Promise<boolean>;
}

/** What the root shares with its parts, more than an app gets. */
export interface MoneyPotsContextValue extends MoneyPotsControls {
  /** Attaches the behavior once, and gives it. */
  attach: () => MoneyPotsController | undefined;
  /** Finds a word by its name. */
  words: MoneyPotsWords;
  /** Writes an amount with its currency. */
  money: (amount: number) => string;
  /** The pots in their order. */
  pots: () => readonly MoneyPot[];
  /** The color of a pot: its own, or one of the chart. */
  colorOf: (pot: MoneyPot) => string;
  /** Says what is in a pot now, for somebody who does not see it. */
  describe: (pot: MoneyPot) => string;
  /** How high the water stands, in percent of the glass. */
  levelOf: (pot: MoneyPot) => string;
  /** All the money the app has put into the pots. */
  total: () => number;
  /** Tells whether `onMove` has not answered for this pot yet. */
  isWaiting: (id: string) => boolean;
  /** What there is to choose from as the size of a drop. */
  sizes: () => readonly number[];
  /** What one drop takes now. */
  size: () => number;
  /** Chooses another size of a drop. */
  setSize: (amount: number) => void;
  /** Whether nobody can move anything right now. */
  isDisabled: () => boolean;
}

export const MoneyPotsContext = createContext<MoneyPotsContextValue | null>(null);

/** Gives a part what the root shares, and names the part when there is no root. */
export const usePots = (part: string): MoneyPotsContextValue => {
  const context = useContext(MoneyPotsContext);
  if (!context) throw new Error(`${part} outside MoneyPots`);
  return context;
};

/** What is in the pots and what can be done with them, for a component of yours inside. */
export const useMoneyPots = (): MoneyPotsControls => usePots("useMoneyPots");
