import type { CurrencySwapController, CurrencySwapValue } from "@rivetjs/cdk/currency-swap";
import { createContext, useContext } from "@rivetjs/reactivity";

import type { CurrencySwapLabels } from "./labels.ts";
import type { CurrencyHoldControls, RateHold } from "./rate-hold.ts";
import type { SwapState } from "./swap-state.ts";

/** What a side is right now: the one that is paid, or the one that is received. */
export type Role = "pay" | "get";

/** What `useCurrencySwap()` gives a component of yours inside. */
export interface CurrencySwapState {
  /** What is paid and received, as people see it now. */
  value: () => CurrencySwapValue;
  /** What is received, in the smallest unit of `value().to`. */
  received: () => number;
  /** How much of `to` one `from` is. */
  rate: () => number;
  /** Lets both sides change places, with their currencies and amounts. */
  swap: () => void;
  /** Puts another currency on one side, `"get"` if nothing is said. The other side keeps its amount. */
  pick: (currency: string, role?: Role) => void;
  /** Sets an amount in the smallest unit of the currency of that side, `"pay"` if nothing is said. */
  setAmount: (amount: number, role?: Role) => void;
  /** How long the rate is held, when there is `holdFor`. */
  hold: CurrencyHoldControls;
}

/** What the root shares with its parts, more than an app gets. */
export interface CurrencySwapContextValue {
  /** The value and what can be done with it, as an app gets it. */
  swap: CurrencySwapState;
  /** The behaviour, attached when somebody asks for it first. */
  controller: () => CurrencySwapController | undefined;
  /** Looks up a text: the one of the app, or ours. */
  label: <K extends keyof CurrencySwapLabels>(key: K) => CurrencySwapLabels[K];
  /** The language that numbers and names are written in. */
  locale: () => string;
  /** Whether people are kept from typing, turning and picking. */
  isDisabled: () => boolean | undefined;
  /** What is shown now, `null` until something was pressed. */
  view: SwapState["view"];
  /** Call it when sides are drawn: what is paid stands first in new ones. */
  startSides: SwapState["startSides"];
  /** Call it when sides are on the page: the behaviour takes hold of the new ones. */
  connectSides: () => void;
  /** Name of a currency in the language of the root. */
  nameOf: (currency: string) => string;
  /** Name of a field: what the side is, and its currency. */
  fieldLabel: (currency: string, role: Role) => string;
  /** The rate of the last days, when the app gives it. */
  trend: () => ((from: string, to: string) => readonly number[]) | undefined;
  /** The currencies to choose from, when the app gives them. */
  currencies: () => readonly string[] | undefined;
  /** Seconds a rate is held, `undefined` when it is not. */
  holdFor: () => number | undefined;
  /** The countdown of the rate, for the ring. */
  hold: RateHold;
}

export const CurrencySwapContext = createContext<CurrencySwapContextValue | null>(null);

/** Gives a part what the root shares, and names the part when there is no root. */
export const useSwap = (part: string): CurrencySwapContextValue => {
  const context = useContext(CurrencySwapContext);
  if (!context) throw new Error(`${part} outside CurrencySwap`);
  return context;
};

/** The value, the rate, how long it is held, and the ways to change them, for a component of yours inside. */
export const useCurrencySwap = (): CurrencySwapState => useSwap("useCurrencySwap").swap;
