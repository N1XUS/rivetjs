import { dateOf } from "@rivetjs/cdk/cashflow-line";
import type { CashflowLineController, CashflowPlan } from "@rivetjs/cdk/cashflow-line";
import { createContext, useContext } from "@rivetjs/reactivity";

import type { FirstPicture } from "./first-picture.ts";
import type { CashflowMonth } from "./month.ts";
import type { CashflowItem, CashflowLinePlan } from "./root-props.ts";
import type { CashflowWords } from "./words.ts";

/** What `useCashflowLine()` gives a component of yours inside. Everything follows a bill in the hand, day by day. */
export interface CashflowLineState {
  /** The month as it comes out right now. */
  plan: () => CashflowLinePlan;
  /** The date of every item, by id. */
  dates: () => Readonly<Record<string, string>>;
  /** The words above, as we write them. */
  headline: () => string;
  /** The words about the lowest day, as we write them. */
  lowest: () => string;
}

/** The day in the bubble, and whose it is. */
export interface CashflowReading {
  /** The day as an ISO date, such as `"2026-12-15"`. */
  date: string;
  /** The bill in the hand, missing when only the line is read. */
  id?: string;
}

/** What the root shares with its parts, more than an app gets. */
export interface CashflowContextValue {
  /** The same as `useCashflowLine` gives an app. */
  state: CashflowLineState;
  /** The month as numbers of days, from the live props. */
  month: CashflowMonth;
  /** Everything the component says, in the language of the app. */
  words: CashflowWords;
  /** The drawing and the places the server writes. */
  first: FirstPicture;
  /** Every bill and payment of the app, on the line or not. */
  all: () => readonly CashflowItem[];
  /** What is there at the end of a day, given as an ISO date. */
  balanceOn: (date: string) => number;
  /** Date of a bill the cdk has moved. Every bill reads it, so that it is ours when the cdk begins. */
  dateOfItem: (id: string) => string | undefined;
  /** The day in the bubble now, `null` without a bubble. */
  reading: () => CashflowReading | null;
  /** The last one: the bubble still says it while it goes. */
  last: () => CashflowReading;
  /** Whether people are kept from moving and pressing bills. */
  isDisabled: () => boolean | undefined;
  /** The behaviour, attached when somebody asks for it first. */
  attach: () => CashflowLineController | undefined;
}

export const CashflowContext = createContext<CashflowContextValue | null>(null);

/** Gives a part what the root shares, and names the part when there is no root. */
export const useCashflow = (part: string): CashflowContextValue => {
  const context = useContext(CashflowContext);
  if (!context) throw new Error(`${part} outside CashflowLine`);
  return context;
};

/** How the month comes out, for a component of yours inside. */
export const useCashflowLine = (): CashflowLineState => useCashflow("useCashflowLine").state;

/** Turns the plan of the cdk into the one of an app, with dates in place of numbers. */
export const viewOf = ({ balances, lowest, outOn }: CashflowPlan): CashflowLinePlan => ({
  balances,
  lowest: { date: dateOf(lowest.day), balance: lowest.balance },
  outOn: outOn === undefined ? undefined : dateOf(outOn),
});
