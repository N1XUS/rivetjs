import type { MoneyPotsEvent } from "@rivetjs/cdk/money-pots";

import type { Given } from "../../utils/given.ts";
import type { MoneyPotsLabels } from "./labels.ts";

/** One pot as the app keeps it. */
export interface MoneyPot {
  /** Names the pot in events and in `move`. */
  id: string;
  /** The name that is written under the glass and read out. */
  name: string;
  /** What is in it, in the smallest unit (`64000` for €640.00). */
  amount: number;
  /** What it should hold, in the smallest unit. */
  goal?: number;
  /** Color of its water: any CSS color. @default the chart colors, one after the other */
  color?: string;
}

/** The props that say what is in the pots and what a drop does. */
export interface MoneyPotsOwnProps {
  /** The pots in their order. Which ones there are may change. Whoever stays keeps their color. */
  pots: readonly MoneyPot[];
  /** How much one drop can take, in the smallest unit. One entry: nothing to choose. @default [2000, 5000, 10000] */
  amounts?: readonly number[];
  /** How much one drop takes now, for a choice of your own. A signal is written too. */
  amount?: Given<number>;
  /** The chosen one at the start. @default the middle one */
  defaultAmount?: number;
  /** Another size of a drop was chosen. */
  onAmountChange?: (amount: number) => void;
  /** Moves the money. Return a promise and the pots wait for it; when it fails the drop flies back. */
  onMove?: (from: string, to: string, amount: number) => unknown;
  /** A drop was lifted, moved, returned or refused, or a move failed. */
  onEvent?: (event: MoneyPotsEvent) => void;
  /** The currency as an ISO 4217 code. @default "USD" */
  currency?: string;
  /** Language of all numbers on the pots. @default the nearest I18nProvider */
  locale?: string;
  /** Every amount as text, for a shape of your own. @default the currency, without cents when there are none */
  formatAmount?: (amount: number) => string;
  /** Whether nobody can move anything right now. */
  isDisabled?: boolean;
  /** Leaves out the ticks in the hand. */
  isSilent?: boolean;
  /** Your words in place of ours. */
  labels?: Partial<MoneyPotsLabels>;
}
