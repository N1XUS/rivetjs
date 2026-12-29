import type { SplitBillController, SplitBillValue } from "@rivetjs/cdk/split-bill";
import { createContext, useContext } from "@rivetjs/reactivity";
import type { Content } from "@rivetjs/runtime/jsx-runtime";

import type { SplitBillPerson } from "./bill-props.ts";
import type { FirstPicture } from "./first-picture.ts";
import type { SplitBillWords } from "./labels.ts";

/** What `useSplitBill()` gives a component of yours inside. Amounts are in the smallest unit. */
export interface SplitBillState {
  /** What everybody pays, by id. Who does not take part is not in it. */
  value: () => SplitBillValue;
  /** What this person pays; `0` for somebody who does not take part. */
  amount: (id: string) => number;
  /** Tells whether this person takes part. */
  isIn: (id: string) => boolean;
  /** Somebody joins or leaves. The last one cannot leave. */
  toggle: (id: string) => void;
  /** This one pays `amount`, the others share the rest as they shared before. */
  setAmount: (id: string, amount: number) => void;
  /** Everybody who takes part pays the same. */
  even: () => void;
}

/** What the root shares with its parts, more than an app gets. */
export interface SplitBillContextValue {
  /** What an app gets, too. */
  bill: SplitBillState;
  /** Finds a word by its name. */
  words: SplitBillWords;
  /** Writes an amount with its currency. */
  money: (amount: number) => string;
  /** What the bill is for, beside the total. */
  label: () => Content;
  /** Everybody who can take part. */
  people: () => readonly SplitBillPerson[];
  /** The color of a person: their own, or one of the chart. */
  colorOf: (person: SplitBillPerson) => string;
  /** Whether nobody can change anything right now. */
  isDisabled: () => boolean | undefined;
  /** The total as the page shows it at first. */
  firstTotal: string;
  /** How a person stands before the browser has touched anything. */
  firstOf: (id: string) => FirstPicture;
  /** Attaches the behavior once, and gives it. */
  attach: () => SplitBillController | undefined;
}

export const SplitBillContext = createContext<SplitBillContextValue | null>(null);

/** Gives a part what the root shares, and names the part when there is no root. */
export const useBill = (part: string): SplitBillContextValue => {
  const context = useContext(SplitBillContext);
  if (!context) throw new Error(`${part} outside SplitBill`);
  return context;
};

/** What everybody pays and what can be done about it, for a component of yours inside. */
export const useSplitBill = (): SplitBillState => useBill("useSplitBill").bill;
