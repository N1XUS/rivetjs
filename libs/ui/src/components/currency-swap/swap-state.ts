import type { CurrencySwapValue, CurrencySwapView } from "@rivetjs/cdk/currency-swap";
import { convertMinor } from "@rivetjs/cdk/money";
import { signal, untrack } from "@rivetjs/reactivity";
import type { Signal } from "@rivetjs/reactivity";

import { readGiven, storeGiven } from "../../utils/given.ts";
import type { Given } from "../../utils/given.ts";

const START: CurrencySwapValue = { from: "EUR", to: "USD", amount: 10000 };

/** The props that hold the value and give the rate. */
export interface SwapProps {
  /** What is paid, in which currency, and what is received. `amount` is in the smallest unit of `from`. */
  value?: Given<CurrencySwapValue>;
  /** The value to start with when the component holds it. @default 100 EUR to USD */
  defaultValue?: CurrencySwapValue;
  /** Tells how much of `to` one `from` is. It is asked again whenever something changes. */
  rate: (from: string, to: string) => number;
}

/** The value, the rate and what people see of them, for the root and its parts. */
export interface SwapState {
  /** The value the app or the component holds. */
  value: () => CurrencySwapValue;
  /** What the controller shows, `null` until something was pressed. */
  view: Signal<CurrencySwapView | null>;
  /** The value people see, also while an app has not answered yet. */
  shown: () => CurrencySwapValue;
  /** How much of `to` one `from` is now. */
  rate: () => number;
  /** The currencies of the app and their rate as one text, to notice a new rate. */
  rateKey: () => string;
  /** What is received, in the smallest unit of its currency. */
  received: () => number;
  /** Call it when sides are drawn: what is paid stands first in new ones. */
  startSides: () => void;
  /** Stores a new value here or in the Signal of the app. */
  set: (value: CurrencySwapValue) => void;
}

/** Creates the value, held by the app when it passes one and by the component otherwise. */
export function createSwapState(props: SwapProps): SwapState {
  const ownValue = signal(untrack(() => props.defaultValue ?? START));
  const view = signal<CurrencySwapView | null>(null);
  const state: SwapState = {
    view,
    value: () => readGiven(props.value) ?? ownValue(),
    shown: () => view()?.value ?? state.value(),
    rate() {
      const { from, to } = state.shown();
      return props.rate(from, to) || 0;
    },
    rateKey() {
      const { from, to } = state.value();
      return [from, to, props.rate(from, to)].join();
    },
    received() {
      const { from, to, amount } = state.shown();
      return view()?.received ?? convertMinor(amount, state.rate(), from, to);
    },
    startSides() {
      const now = untrack(view);
      if (now?.isTurned) view.set({ ...now, isTurned: false });
    },
    set: (next) => storeGiven(props.value, ownValue, next),
  };
  return state;
}
