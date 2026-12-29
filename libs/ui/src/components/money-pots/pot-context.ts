import { createContext, useContext } from "@rivetjs/reactivity";
import type { Content } from "@rivetjs/runtime/jsx-runtime";

import type { MoneyPot } from "./pots-props.ts";

/** What the function child of `Pot` gets. */
export interface MoneyPotState {
  /** Names the pot in events and in `move`. */
  id: string;
  /** The name of the pot, as the app gives it. */
  name: () => string;
  /** What is in it, as it is written. A drop in the air is not in it. */
  amount: () => string;
  /** What is in it, in the smallest unit. */
  value: () => number;
  /** What it should hold, as it is written, `undefined` without a goal. */
  goal: () => string | undefined;
  /** How far it is to the goal, 0 to 1. Without a goal: its part of all the money. */
  share: () => number;
  /** Tells whether the goal is reached. */
  isDone: () => boolean;
  /** Tells whether `onMove` has not answered yet. */
  isWaiting: () => boolean;
  /** Tells whether a drop was taken from it and is in the air. */
  isHeld: () => boolean;
  /** Takes a drop out of it, or lets the one in the air fall into it. */
  choose: () => void;
  /** `Tank`, `PotName`, `PotAmount` and `PotGoal` as we draw them. */
  defaultChildren: () => Content;
}

/** What a pot shares with its parts, more than an app gets. */
export interface PotContextValue extends MoneyPotState {
  /** The pot as the app keeps it. */
  pot: () => MoneyPot;
}

export const PotContext = createContext<PotContextValue | null>(null);

/** Gives a part the pot it stands in, and names the part when there is none. */
export const usePot = (part: string): PotContextValue => {
  const pot = useContext(PotContext);
  if (!pot) throw new Error(`${part} outside MoneyPots.Pot`);
  return pot;
};
